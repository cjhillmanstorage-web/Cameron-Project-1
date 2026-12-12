#!/usr/bin/env bash
# Double-click to deploy on a Mac. (If macOS refuses to open it, right-click it and choose Open.)
cd "$(dirname "$0")" && bash scripts/deploy.sh
echo; read -n 1 -s -r -p "Press any key to close this window."
