"""Exact BM25 ranking over the selected documents, without an API call."""
from collections import Counter
from heapq import nlargest
import math
import re


def keyword_search(collection, ids, query, top_k):
    rows = collection.get(where={"document_id": {"$in": sorted(ids)}},
                          include=["documents", "metadatas"])
    terms = set(re.findall(r"\w+", query.casefold()))
    counts, lengths, frequency = [], [], Counter()
    for text in rows["documents"]:
        words = re.findall(r"\w+", text.casefold())
        hits = Counter(word for word in words if word in terms)
        frequency.update(hits.keys())
        counts.append(hits)
        lengths.append(len(words))
    if not counts:
        return []
    average = sum(lengths) / len(counts) or 1
    weights = {word: math.log((len(counts) + 1) / (n + 0.5)) for word, n in frequency.items()}

    def score(i):
        penalty = 1.2 * (0.25 + 0.75 * lengths[i] / average)
        return sum(weights[word] * n * 2.2 / (n + penalty) for word, n in counts[i].items())

    return [{"text": rows["documents"][i], "metadata": rows["metadatas"][i],
             "distance": 1 / (1 + score(i))}
            for i in nlargest(top_k, range(len(counts)), key=score)]
