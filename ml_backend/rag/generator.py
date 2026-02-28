import os
from langchain_ollama import OllamaLLM
from langchain_core.prompts import PromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser
from .vector_store import get_retriever

def generate_remedial_plan(topic_name: str) -> str:
    """
    RAG Pipeline:
    1. Looks up `topic_name` in the FAISS Vector Database (Textbook).
    2. Retrieves the 2 most relevant paragraphs.
    3. Pipes the retrieved context + the student's weakness into Ollama (llama3).
    4. Generates a custom 2-paragraph study plan.
    """
    
    # 1. Setup Retrieval
    retriever = get_retriever()
    
    # 2. Setup Local LLM (Ollama)
    # The default URL is http://localhost:11434
    print("🔌 Connecting to Local Ollama instance...")
    llm = OllamaLLM(model="llama3", temperature=0.3)
    
    # 3. Define Prompt Template
    template = """You are GraphEDU's elite AI Tutor. A student taking an exam on Data Structures has been predicted 
    by our neural networks to struggle with or fail the topic: "{topic}". 
    
    Use the following exact textbook material to generate a short, highly-targeted remedial study plan for them.
    Do NOT invent facts. Only use the provided context.
    Keep your response to a maximum of 3 sentences explaining the core concept, and 2 sentences of why it is important.
    
    Textbook Context:
    {context}
    
    Student Weakness: {topic}
    
    Remedial Tutorial:"""
    
    prompt = PromptTemplate.from_template(template)
    
    # helper to format documents
    def format_docs(docs):
        return "\n\n".join(doc.page_content for doc in docs)
        
    # 4. Construct the RAG Chain
    rag_chain = (
        {"context": retriever | format_docs, "topic": RunnablePassthrough()}
        | prompt
        | llm
        | StrOutputParser()
    )
    
    # 5. Execute Chain
    print(f"\n🧠 [RAG ENGINE] Triggered for weakness: {topic_name}")
    print("🧠 [RAG ENGINE] Retrieving context vectors & generating tutorial...")
    
    result = rag_chain.invoke(topic_name)
    return result

if __name__ == "__main__":
    # Test
    print(generate_remedial_plan("Pointers and Memory Addresses"))
