package main

import (
	"context"
	"fmt"
	"homelab-agent/internal/sysx"
	"math"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"time"
)

type localWirelessIface struct {
	Name       string
	Type       string
	SSID       string
	Channel    int
	FreqMHz    int
	WidthMHz   int
	TxPowerDbm int
}

var (
	reIWChannel = regexp.MustCompile(`channel\s+(\d+)\s+\((\d+)\s+MHz\)(?:,\s*width:\s*(\d+)\s+MHz)?`)
	reIWTxPower = regexp.MustCompile(`txpower\s+([0-9.]+)\s+dBm`)
	reIWStation = regexp.MustCompile(`^Station\s+([0-9a-fA-F]{2}(?::[0-9a-fA-F]{2}){5})\s+`)
	reIWSignal  = regexp.MustCompile(`(-?\d+)\s+dBm`)
	reIWBitrate = regexp.MustCompile(`([0-9.]+)\s+MBit/s`)
)

func parseLocalIWDev(raw string) []localWirelessIface {
	var out []localWirelessIface
	var cur *localWirelessIface
	flush := func() {
		if cur != nil && cur.Name != "" {
			out = append(out, *cur)
		}
		cur = nil
	}
	for _, line := range strings.Split(raw, "\n") {
		trim := strings.TrimSpace(line)
		if strings.HasPrefix(trim, "Interface ") {
			flush()
			cur = &localWirelessIface{Name: strings.TrimSpace(strings.TrimPrefix(trim, "Interface "))}
			continue
		}
		if cur == nil {
			continue
		}
		switch {
		case strings.HasPrefix(trim, "type "):
			cur.Type = strings.TrimSpace(strings.TrimPrefix(trim, "type "))
		case strings.HasPrefix(trim, "ssid "):
			cur.SSID = strings.TrimSpace(strings.TrimPrefix(trim, "ssid "))
		case strings.HasPrefix(trim, "channel "):
			if m := reIWChannel.FindStringSubmatch(trim); len(m) >= 3 {
				cur.Channel, _ = strconv.Atoi(m[1])
				cur.FreqMHz, _ = strconv.Atoi(m[2])
				if len(m) >= 4 && m[3] != "" {
					cur.WidthMHz, _ = strconv.Atoi(m[3])
				}
			}
		case strings.HasPrefix(trim, "txpower "):
			if m := reIWTxPower.FindStringSubmatch(trim); len(m) >= 2 {
				if f, err := strconv.ParseFloat(m[1], 64); err == nil {
					cur.TxPowerDbm = int(math.Round(f))
				}
			}
		}
	}
	flush()
	return out
}

func localIfaceBand(ifx localWirelessIface) (shortBand, displayBand string) {
	if ifx.FreqMHz >= 5925 {
		return "6g", "6 GHz"
	}
	if ifx.FreqMHz >= 4900 || ifx.Channel > 14 {
		return "5g", "5 GHz"
	}
	return "2.4g", "2.4 GHz"
}

func parseLocalIWStationDump(ifx localWirelessIface, raw string) map[string]apClientInfo {
	res := make(map[string]apClientInfo)
	band, _ := localIfaceBand(ifx)
	ssid := ifx.SSID
	if ssid == "" {
		if band == "5g" {
			ssid = "WLAN 5G"
		} else {
			ssid = "WLAN 2.4G"
		}
	}

	var curMAC string
	var cur apClientInfo
	var txMbps, rxMbps float64
	flush := func() {
		if curMAC == "" {
			return
		}
		phy := int(math.Round(math.Max(txMbps, rxMbps)))
		if phy > 0 {
			cur.LinkSpeedMbps = phy
		}
		if cur.SignalDbm < 0 && cur.SNR == 0 {
			snr := cur.SignalDbm - (-95)
			if snr < 0 {
				snr = 0
			}
			cur.SNR = snr
		}
		res[curMAC] = cur
		curMAC = ""
		txMbps, rxMbps = 0, 0
	}

	for _, line := range strings.Split(raw, "\n") {
		trim := strings.TrimSpace(line)
		if m := reIWStation.FindStringSubmatch(trim); len(m) >= 2 {
			flush()
			curMAC = strings.ToUpper(m[1])
			cur = apClientInfo{
				Ifname:     ifx.Name,
				UplinkNode: "router",
				Band:       band,
				SSID:       ssid,
				Online:     true,
			}
			continue
		}
		if curMAC == "" {
			continue
		}
		switch {
		case strings.HasPrefix(trim, "signal:"):
			if m := reIWSignal.FindStringSubmatch(trim); len(m) >= 2 {
				cur.SignalDbm, _ = strconv.Atoi(m[1])
			}
		case strings.HasPrefix(trim, "signal avg:"):
			if cur.SignalDbm == 0 {
				if m := reIWSignal.FindStringSubmatch(trim); len(m) >= 2 {
					cur.SignalDbm, _ = strconv.Atoi(m[1])
				}
			}
		case strings.HasPrefix(trim, "tx bitrate:"):
			if m := reIWBitrate.FindStringSubmatch(trim); len(m) >= 2 {
				txMbps, _ = strconv.ParseFloat(m[1], 64)
			}
		case strings.HasPrefix(trim, "rx bitrate:"):
			if m := reIWBitrate.FindStringSubmatch(trim); len(m) >= 2 {
				rxMbps, _ = strconv.ParseFloat(m[1], 64)
			}
		case strings.HasPrefix(trim, "connected time:"):
			fields := strings.Fields(strings.TrimPrefix(trim, "connected time:"))
			if len(fields) >= 1 {
				cur.UptimeSec, _ = strconv.ParseInt(fields[0], 10, 64)
			}
		case strings.HasPrefix(trim, "rx bytes:"):
			fields := strings.Fields(strings.TrimPrefix(trim, "rx bytes:"))
			if len(fields) >= 1 {
				if b, err := strconv.ParseFloat(fields[0], 64); err == nil {
					cur.TotalRxGB = round2(b / (1024 * 1024 * 1024))
				}
			}
		case strings.HasPrefix(trim, "tx bytes:"):
			fields := strings.Fields(strings.TrimPrefix(trim, "tx bytes:"))
			if len(fields) >= 1 {
				if b, err := strconv.ParseFloat(fields[0], 64); err == nil {
					cur.TotalTxGB = round2(b / (1024 * 1024 * 1024))
				}
			}
		}
	}
	flush()
	return res
}

func iwBinaryPath() string {
	for _, p := range []string{"/usr/sbin/iw", "/sbin/iw", "/usr/bin/iw"} {
		if path, err := exec.LookPath(p); err == nil {
			return path
		}
	}
	if path, err := exec.LookPath("iw"); err == nil {
		return path
	}
	return ""
}

func fetchLocalOpenWrtWireless(parent context.Context) (map[string]apClientInfo, bool) {
	iwBin := iwBinaryPath()
	if iwBin == "" {
		return make(map[string]apClientInfo), false
	}
	ctx, cancel := context.WithTimeout(parent, 4*time.Second)
	defer cancel()

	devOut, err := sysx.Command(ctx, iwBin, "dev").Output()
	if err != nil || len(devOut) == 0 {
		return make(map[string]apClientInfo), false
	}
	ifaces := parseLocalIWDev(string(devOut))
	res := make(map[string]apClientInfo)
	foundAP := false
	for _, ifx := range ifaces {
		if !strings.EqualFold(ifx.Type, "AP") {
			continue
		}
		foundAP = true
		dumpOut, err := sysx.Command(ctx, iwBin, "dev", ifx.Name, "station", "dump").Output()
		if err != nil || len(dumpOut) == 0 {
			continue
		}
		for mac, info := range parseLocalIWStationDump(ifx, string(dumpOut)) {
			res[mac] = info
		}
	}
	return res, foundAP
}

func fetchLocalOpenWrtRadios(parent context.Context) ([]RadioTelemetry, bool) {
	iwBin := iwBinaryPath()
	if iwBin == "" {
		return nil, false
	}
	ctx, cancel := context.WithTimeout(parent, 4*time.Second)
	defer cancel()

	devOut, err := sysx.Command(ctx, iwBin, "dev").Output()
	if err != nil || len(devOut) == 0 {
		return nil, false
	}
	ifaces := parseLocalIWDev(string(devOut))
	var radios []RadioTelemetry
	for _, ifx := range ifaces {
		if !strings.EqualFold(ifx.Type, "AP") {
			continue
		}
		_, displayBand := localIfaceBand(ifx)
		clientsCount := 0
		if dumpOut, err := sysx.Command(ctx, iwBin, "dev", ifx.Name, "station", "dump").Output(); err == nil {
			clientsCount = len(parseLocalIWStationDump(ifx, string(dumpOut)))
		}
		freqStr := ""
		if ifx.FreqMHz > 0 {
			freqStr = fmt.Sprintf("%.3f GHz", float64(ifx.FreqMHz)/1000.0)
		}
		radios = append(radios, RadioTelemetry{
			Iface:         ifx.Name,
			Band:          displayBand,
			SSID:          ifx.SSID,
			Channel:       ifx.Channel,
			FreqGHz:       freqStr,
			WidthMHz:      ifx.WidthMHz,
			TxPowerDbm:    ifx.TxPowerDbm,
			NoiseFloorDbm: -95,
			ClientsCount:  clientsCount,
			StrongestDbm:  -100,
		})
	}
	if len(radios) == 0 {
		return nil, false
	}
	return radios, true
}
