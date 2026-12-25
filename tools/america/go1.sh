set -e
cd /home/claude/am
for r in s a; do python3 ras2.py $r | tail -1; (cd $r; ../../east/seg $(python3 -c "import json;g=json.load(open('grid.json'));print(g[0],g[1])") 40); python3 tl2.py $r > /tmp/tl_$r.log; head -1 /tmp/tl_$r.log; done
