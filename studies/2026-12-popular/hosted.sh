#!/usr/bin/env bash
set -euo pipefail
root=$(git rev-parse --show-toplevel)
study="$root/studies/2026-12-popular"
temp=$(mktemp -d)
server_pid=''
cleanup() {
  if test -n "$server_pid"; then kill "$server_pid" 2>/dev/null || true; fi
  rm -rf "$temp"
}
trap cleanup EXIT
field() { node -p "require('./studies/2026-12-popular/protocol.json').$1"; }
tag=$(field runtimeTag)
file=$(field modelFile)
revision=$(field modelRevision)
curl --fail --location --silent --show-error --retry 3 -o "$temp/runtime.tar.gz" "https://github.com/ggml-org/llama.cpp/releases/download/$tag/llama-$tag-bin-ubuntu-x64.tar.gz"
printf '%s  %s\n' "$(field runtimeSHA256)" "$temp/runtime.tar.gz" | sha256sum -c -
tar xf "$temp/runtime.tar.gz" -C "$temp"
server=$(find "$temp" -name llama-server -type f -print -quit)
curl --fail --location --silent --show-error --retry 3 -o "$temp/model.gguf" "https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF/resolve/$revision/$file?download=true&run=${GITHUB_RUN_ID:-local}"
printf '%s  %s\n' "$(field modelSHA256)" "$temp/model.gguf" | sha256sum -c -
export LD_LIBRARY_PATH="$(dirname "$server"):${LD_LIBRARY_PATH:-}"
"$server" -m "$temp/model.gguf" --alias pilot --host 127.0.0.1 --port 8080 -ngl 0 -t 3 -c 8192 -np 1 > "$temp/server.log" 2>&1 &
server_pid=$!
for i in $(seq 1 120); do
  if curl -fs http://127.0.0.1:8080/health >/dev/null; then break; fi
  if ! kill -0 "$server_pid" 2>/dev/null; then cat "$temp/server.log"; exit 1; fi
  sleep 1
done
curl -fsS http://127.0.0.1:8080/health
node "$study/run.js" "$@"
