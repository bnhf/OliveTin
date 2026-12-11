#!/bin/bash
# fastchannels.sh
# 2026.12.03

source /config/one-click.sh || { echo "one-click.sh not found in /config"; exit 1; }

hostPort="$3"

# one-clickPreflight <HOST_PORT arg> [label for status messages]
one-clickPreflight "$hostPort"

# one-clickVolume <label> <choice> <customName> <newName> -- reuse an existing volume (external), create <newName> if missing, else exit 1
one-clickVolume "Data" "${10}" "${11}" fastchannels_data
dataVolume=$oneClickVolume; dataExternal=$oneClickVolumeExternal
one-clickVolume "adb" "${12}" "${13}" fastchannels_adb
adbVolume=$oneClickVolume; adbExternal=$oneClickVolumeExternal

envVars=(
"TAG=$1"
"CONTAINER_NAME=$extension"
"CONTAINER_HOSTNAME=$extension"
"DOMAIN=$2"
"HOST_PORT=$3"
"DOCKER_RUNTIME=$4"
"GPU_DEVICE=$5"
"GPU_DEVICE2=$6"
"WSL_LIB_DIR=$7"
"NVIDIA_VISIBLE_DEVICES=$(emptyIfHash "$8")"
"NVIDIA_DRIVER_CAPABILITIES=$(emptyIfHash "$9")"
"DATA_VOLUME=$dataVolume"
"DATA_EXTERNAL=$dataExternal"
"ADB_VOLUME=$adbVolume"
"ADB_EXTERNAL=$adbExternal"
)

# one-clickCreateStack -- no args; uses the envVars[] array above
one-clickCreateStack
