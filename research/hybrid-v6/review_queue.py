"""Read-only V6-H review planner. Run from repo root. No score or verdict export."""
import argparse
import csv
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def number(v):
    s, a = map(int, v.split(':'))
    require(1 <= s <= 114 and a > 0, v)
    return s, a


def key(a, b):
    require(a != b, a)
    return tuple(sorted((a, b), key=number))


def plan(cp, limit):
    rows = defaultdict(dict)
    queries = set()
    for batch in cp['verifiedPilotRanks'] + cp['additionalBatches']:
        path = Path(batch.get('rankPath') or batch['path'])
        data = path.read_bytes()
        require(hashlib.sha256(data).hexdigest() == batch['rankSha256'], path)
        seen = set()
        count = 0
        for r in csv.DictReader(data.decode().splitlines(), delimiter='\t'):
            a, b = r['query'], r['target']
            bucket = rows[key(a, b)]
            require((a, b) not in bucket and a not in queries, (path, a, b))
            require(r['queue'] in ('required', 'priority', 'deferred'), r)
            bucket[a, b] = r['queue']
            seen.add(a)
            count += 1
        require(count == batch['candidates'], path)
        queries.update(seen)

    done, held, resolved = set(), set(), set()
    for batch in cp['decisionBatches']:
        pairs = json.loads(Path(batch['path']).read_text(encoding='utf8'))['pairs']
        n = 0
        for p in pairs:
            k = key(*p['pair'])
            if p['decision'].startswith('hold_'):
                held.add(k)
                continue
            require(p['decision'] in ('retain_canonical', 'reject_candidate',
                    'reject_semantic', 'accept_for_pilot'), p['decision'])
            require(k not in resolved and p['discoveryDirections'], k)
            resolved.add(k)
            n += 1
            for d in map(tuple, p['discoveryDirections']):
                require(d in rows.get(k, {}) and d not in done, d)
                done.add(d)
        require(n == batch['resolvedPairs'], batch['path'])
    held -= resolved
    refs = {key(p['from'], p['to']) for p in cp['first_pass']['notes']
            if p['proposal'].startswith('explicit_source_reference')}
    refs.update(key(p['from'], p['to']) for p in cp['deferredSourceReferences'])
    registry = json.loads(Path(cp['sourceOverlay']['registry']).read_text(encoding='utf8'))
    refs.update(key(r['sourceVerse'], r['targetVerse']) for r in registry['references'])
    refs.update(key(r['query'], r['target']) for r in cp['sourceOverlay']['requiredAdditions'])
    pools = defaultdict(list)
    for k, directions in rows.items():
        pending = sorted(set(directions) - done)
        if not pending:
            continue
        if k in held:
            name = 'held'
        elif k in resolved:
            name = 'reconcile'
        elif k in refs:
            name = 'source'
        else:
            name = min((directions[d] for d in pending),
                       key=['required', 'priority', 'deferred'].index)
        pools[name].append(pending)
    # Explicit citations may be absent from retrieval. Never count these as ranks.
    extra = sorted(refs - rows.keys() - resolved, key=lambda k: tuple(map(number, k)))
    def order(ds):
        return min((number(a), number(b)) for a, b in ds)
    for group in pools.values():
        group.sort(key=order)
    sample = sorted(pools['deferred'], key=lambda ds:
                    hashlib.sha256(str(ds).encode()).digest())
    # Mix protected evidence, passage neighbours, and a reproducible tail control.
    todo = []
    for name, size in [('source', 4), ('required', 2),
                       ('priority', 2), ('deferred', 1), ('reconcile', 1)]:
        pool = sample if name == 'deferred' else pools[name]
        todo.extend(pool[:size])
    if pools['reconcile'] and limit >= 9:
        todo.insert(0, todo.pop())
    for name in ('source', 'required', 'priority', 'deferred', 'reconcile'):
        if len(todo) >= limit:
            break
        for ds in pools[name]:
            if ds not in todo:
                todo.append(ds)
            if len(todo) >= limit:
                break
    return dict(queries=len(queries), directions=sum(map(len, rows.values())),
                uniquePairs=len(rows), decidedPairs=len(resolved),
                decidedDirections=len(done), pendingPairsByQueue=Counter(
                    {k: len(v) for k, v in pools.items()}),
                heldPairs=sorted(held), outsideRanks=extra,
                nextDirections=todo[:limit])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit', type=int, default=9, choices=range(1, 51))
    args = parser.parse_args()
    state = json.loads(Path('work/hybrid-v6/checkpoint.json').read_text(encoding='utf8'))
    print(json.dumps(plan(state, args.limit), ensure_ascii=False))
