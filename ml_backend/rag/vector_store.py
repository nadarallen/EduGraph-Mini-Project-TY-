import os
from langchain_community.document_loaders import TextLoader
from langchain_text_splitters import MarkdownHeaderTextSplitter, RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings

DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "data_structures_textbook.md")
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "faiss_db")

def init_vector_store():
    # 1. Check if DB already exists
    if os.path.exists(DB_PATH):
        print("✅ FAISS DB already exists. Loaded from disk.")
        embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        return FAISS.load_local(DB_PATH, embeddings, allow_dangerous_deserialization=True)

    print("⚠️ FAISS DB not found. Initializing and embedding knowledge base...")
    
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Missing knowledge base file at {DATA_PATH}")

    # 2. Load markdown file
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        text = f.read()

    # 3. Split by Markdown headers first (to keep context together)
    headers_to_split_on = [
        ("#", "Header 1"),
        ("##", "Header 2"),
    ]
    markdown_splitter = MarkdownHeaderTextSplitter(headers_to_split_on=headers_to_split_on)
    md_header_splits = markdown_splitter.split_text(text)

    # 4. Further split into manageable chunks
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=50
    )
    splits = text_splitter.split_documents(md_header_splits)

    # 5. Embed using HuggingFace sentence transformers (local, fast, free)
    embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
    
    # 6. Create FAISS Vector Database
    vectorstore = FAISS.from_documents(documents=splits, embedding=embeddings)
    
    # 7. Save to disk so we don't re-embed every time Server restarts
    vectorstore.save_local(DB_PATH)
    print("✅ Knowledge Base embedded and saved to FAISS DB!")
    
    return vectorstore

def get_retriever():
    vectorstore = init_vector_store()
    # Retrieve top 2 most relevant chunks
    return vectorstore.as_retriever(search_kwargs={"k": 2})

if __name__ == "__main__":
    init_vector_store()
