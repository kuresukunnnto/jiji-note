set -e
cd /home/claude/east; python3 ras.py | tail -1; ./seg 5600 8831 40; python3 tl.py >/tmp/tl.log; python3 merge.py | tail -4; cp ../lite/borders.js borders_raw.js; python3 oldline.py | tail -1; python3 gap.py >/dev/null; python3 patch.py | tail -1; python3 smooth.py | tail -1; cd ../glb; node pack_gl.mjs | grep "nA\|gz\|dev"
