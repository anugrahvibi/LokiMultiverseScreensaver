#!/bin/bash
# One snapshot. Never wake a suspended discrete GPU to poll it.
read -r _ user nice sys idle wait irq soft steal _ < /proc/stat || exit 1
ram=$(awk '/^MemTotal:/ {total=$2} /^MemAvailable:/ {avail=$2} END {if(total && avail) print int(100-100*avail/total+0.5)}' /proc/meminfo)
for sensor in /sys/class/hwmon/hwmon*; do
  case $(<"$sensor/name") in
    coretemp|k10temp) temp=$(<"$sensor/temp1_input"); break ;;
  esac
done
for card in /sys/class/drm/card[0-9]*/device; do
  [[ -f $card/vendor && $(<"$card/vendor") == 0x10de ]] || continue
  if [[ $(<"$card/power/runtime_status") == active ]]; then
    gpu=$(timeout 2 nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits 2>/dev/null)
    [[ $gpu =~ ^[0-9]+$ ]] || gpu=-
  fi
  break
done
for bat in /sys/class/power_supply/BAT*; do
  [[ -r $bat/capacity ]] || continue
  charge=$(<"$bat/capacity")
  status=$(<"$bat/status")
  status=${status// /_}
  break
done
wifi=0
for interface in /sys/class/net/*; do
  [[ -d $interface/wireless || -e $interface/phy80211 ]] || continue
  if read -r carrier 2>/dev/null < "$interface/carrier" && [[ $carrier == 1 ]]; then
    wifi=1
    break
  fi
done
echo "$((user+nice+sys+idle+wait+irq+soft+steal)) $((idle+wait)) ${ram:--} ${gpu:--} ${temp:--} ${charge:--} ${status:--} $wifi"
