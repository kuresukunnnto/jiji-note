set -e
cd /home/claude/am; python3 join.py | tail -5; cd ../east; bash go.sh | grep "open\|dev\|gz"
