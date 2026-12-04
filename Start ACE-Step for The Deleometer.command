#!/bin/zsh

set -euo pipefail

ace_step_install="${DELEOMETER_ACE_STEP_DIR:-${HOME}/Library/Application Support/The Deleometer/ACE-Step-1.5/ACE-Step-1.5}"
ace_step_python="${ace_step_install}/python_embeded/bin/python3.11"

if curl -fsS http://127.0.0.1:8001/health >/dev/null 2>&1; then
  echo "ACE-Step is already running for The Deleometer at http://127.0.0.1:8001"
  echo "You can close this window."
  read -r "?Press Return to close. "
  exit 0
fi

if [[ ! -x "${ace_step_python}" || ! -f "${ace_step_install}/acestep/api_server.py" ]]; then
  echo "ACE-Step was not found at:"
  echo "${ace_step_install}"
  echo
  echo "Install ACE-Step first, or set DELEOMETER_ACE_STEP_DIR to its folder."
  read -r "?Press Return to close. "
  exit 1
fi

cd "${ace_step_install}"
export ACESTEP_LM_BACKEND="mlx"
export ACESTEP_INIT_LLM="true"
export ACESTEP_LM_MODEL_PATH="acestep-5Hz-lm-1.7B"
export TOKENIZERS_PARALLELISM="false"
export PYTHONPATH="."
export MPLCONFIGDIR="${ace_step_install}/.cache/matplotlib"
mkdir -p "${MPLCONFIGDIR}"

echo "Starting the free local vocal engine for The Deleometer..."
echo "Keep this Terminal window open while you create sung tracks in Obsidian."
echo "When 'Application startup complete' appears, use Check connection in The Deleometer settings."
echo "Press Control-C here when you want to stop the vocal engine."
echo

exec "${ace_step_python}" acestep/api_server.py --host 127.0.0.1 --port 8001
