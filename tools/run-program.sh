#!/usr/bin/env bash
# Runs one registered vowel-marking program for the vowel-programs Action. This script is trusted; the
# program itself runs only inside the last container below: no network, no token, no secrets, an
# unprivileged user, a read-only copy of itself, limited CPU, memory, processes and time.
#
# Env: ID REPO SHA DIR RUN KIND IMAGE SINCE (checked by tools/vowel-programs.ts list).
# Reads in/practice.txt and in/$ID.txt; writes out/status.json, out/{practice,hidden}.{out,err}.
set -uo pipefail
mkdir -p out work
fail() { node -e 'require("fs").writeFileSync("out/status.json", JSON.stringify({ error: process.argv[1] }))' "$1"; exit 0; }

# 1. The program at its commit, without its history.
git init -q work/prog && git -C work/prog fetch -q --depth 1 "https://github.com/$REPO" "$SHA" && git -C work/prog checkout -q FETCH_HEAD \
  || fail "could not fetch $REPO at $SHA"
rm -rf work/prog/.git
[ -d "work/prog/$DIR" ] || fail "the repository has no folder $DIR"
[ "$(du -sm work/prog | cut -f1)" -le 1024 ] || fail "the repository is over 1 GB"
docker pull -q "$IMAGE" > /dev/null || fail "could not pull $IMAGE"

# 2. Its dependencies: names and versions only, released before it was registered. Python takes wheels
#    only and npm runs no scripts, so no package code runs while they install.
mkdir -p work/deps
node dhad/tools/vowel-programs.ts deps "work/prog/$DIR" "$KIND" "$SINCE" work/deps.list 2> work/deps.err || fail "$(head -c 300 work/deps.err)"
if [ -s work/deps.list ]; then
  if [ "$KIND" = python ]; then
    timeout 900 docker run --rm -v "$PWD/work/deps.list:/req.txt:ro" -v "$PWD/work/deps:/deps" "$IMAGE" \
      uv pip install --no-config --python python3 --target /deps --only-binary :all: --index-url https://pypi.org/simple \
      --exclude-newer "$SINCE" -r /req.txt > work/install.log 2>&1 || fail "installing requirements.txt failed: $(tail -c 300 work/install.log)"
  else
    cp work/deps.list work/deps/package.json
    timeout 900 docker run --rm -v "$PWD/work/deps:/deps" -w /deps "$IMAGE" \
      npm install --ignore-scripts --omit=dev --no-audit --no-fund --registry https://registry.npmjs.org/ --userconfig /dev/null \
      --before "$SINCE" > work/install.log 2>&1 || fail "installing package.json dependencies failed: $(tail -c 300 work/install.log)"
    rm -rf "work/prog/$DIR/node_modules" && mv work/deps/node_modules "work/prog/$DIR/node_modules"
  fi
fi

# 3. The program: hemistichs on stdin, the same lines vowelled on stdout.
run_set() { # $1 = practice | hidden, $2 = input file; prints the exit code
  if [ ! -s "$2" ]; then : > "out/$1.out"; echo 0; return; fi
  timeout 1800 docker run --rm -i --name "prog-$1" --network none --cpus 3 --memory 8g --memory-swap 8g --pids-limit 512 \
    --cap-drop ALL --security-opt no-new-privileges --user 65534:65534 --read-only --tmpfs /tmp:rw,size=1g \
    -e HOME=/tmp -e PYTHONPATH=/deps -e PYTHONDONTWRITEBYTECODE=1 \
    -v "$PWD/work/prog:/prog:ro" -v "$PWD/work/deps:/deps:ro" -w "/prog/$DIR" \
    "$IMAGE" sh -c "$RUN" < "$2" 2> "out/$1.err" | head -c 50000000 > "out/$1.out"
  local code=${PIPESTATUS[0]}
  docker rm -f "prog-$1" > /dev/null 2>&1
  truncate -s '<200K' "out/$1.err"
  echo "$code"
}
p=$(run_set practice in/practice.txt)
start=$(date +%s)
h=$(run_set hidden "in/$ID.txt")
secs=$(( $(date +%s) - start ))
node -e 'require("fs").writeFileSync("out/status.json", JSON.stringify({ seconds: +process.argv[1], practice: { exit: +process.argv[2] }, hidden: { exit: +process.argv[3] } }))' "$secs" "$p" "$h"
