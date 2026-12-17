from app.embeddings.embedder import embed_texts
from app.storage import chroma_store
from app.embeddings.local import keyword_search
from itertools import zip_longest
import logging

def retrieve_chunks(
    query: str,
    top_k: int = 5,
    selected_document_ids: list[str] | None = None
):
    """
    Retrieve relevant chunks, optionally restricted to selected documents.

    None means search all documents.
    An empty list means search no documents.
    """

    if top_k < 1:
        raise ValueError("top_k must be at least 1.")

    where = None

    if selected_document_ids is not None:
        # Remove duplicate IDs while preserving order.
        selected_document_ids = list(dict.fromkeys(selected_document_ids))

        if not selected_document_ids:
            return []

        where = {
            "document_id": {"$in": selected_document_ids}
        }

    collection = chroma_store.collection
    records = collection.get(where=where, include=["metadatas"])
    groups = {False: set(), True: set()}
    for meta in records["metadatas"]:
        groups[meta.get("local", False)].add(meta["document_id"])

    def search(ids, vector):
        results = collection.query(
            query_embeddings=[vector], n_results=top_k,
            where={"document_id": {"$in": sorted(ids)}},
            include=["documents", "metadatas", "distances"],
        )
        return [{"text": text, "metadata": meta, "distance": distance}
                for text, meta, distance in zip(results["documents"][0],
                                                results["metadatas"][0],
                                                results["distances"][0])]

    semantic, local = [], []
    if groups[False]:
        try:
            vector = embed_texts([query], task_type="RETRIEVAL_QUERY")[0]
        except Exception:
            logging.warning("Using keyword search for semantic documents")
            groups[True].update(groups[False])
        else:
            semantic = search(groups[False], vector)
    if groups[True]:
        local = keyword_search(collection, groups[True], query, top_k)
    # Distances from different models are not comparable. Alternate by rank.
    return [hit for pair in zip_longest(local, semantic) for hit in pair if hit][:top_k]
