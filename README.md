# Curiosity

**A study workspace that turns your course materials into grounded explanations and active practice.**

Curiosity brings readings, lecture slides, conversations, and revision tools together in one place. Upload material for a subject, ask a question, and explore answers linked to the passages that informed them. When you are ready to practise, turn the same material into quizzes, flashcards, mock exams, and more.

## The problem

Studying from a collection of PDFs, slides, and notes often means switching between files, searching for the right passage, and creating practice material by hand. General-purpose AI assistants can help explain a topic, but their responses may draw on knowledge beyond the specific material a course expects students to learn.

Curiosity is designed around that course context. It retrieves passages from uploaded sources before generating a response, giving students a way to study from their own material and trace the response back to it.

## Preview

A typical session takes you from a subject library to a source-backed study activity:

```text
Study desk                     Study workspace
┌──────────────────────┐       ┌────────────┬───────────────────┬──────────────┐
│ Subjects             │       │ Subject    │ Tutor / Quiz / …  │ Sources      │
│ Recent chats         │  →    │ and chats  │                   │ and reader   │
│ Upload · Practice    │       │            │ Question + answer │              │
│ Flashcards due       │       │            │ with references   │ Course plan  │
└──────────────────────┘       └────────────┴───────────────────┴──────────────┘
```

Create a subject, add PDF, Word, or PowerPoint files, choose a study mode and explanation depth, and ask about a topic. Open a cited source to inspect the supporting passage in the reader. The workspace also keeps recent conversations, course-plan progress, and flashcards due for review close at hand.

## What you can do

- **Build a subject library:** Organize readings, lecture slides, and notes by subject. Upload PDF, DOCX, and PPTX files and revisit them in the built-in reader.
- **Ask questions grounded in your material:** Curiosity searches the subject's sources for relevant passages and uses them as context for its responses. References include the source name, page, and an excerpt.
- **Choose how to study:** Switch between seven modes to move from understanding a topic to practising and revising it.
- **Adjust the depth:** Choose beginner, intermediate, or advanced explanations to match your current understanding.
- **Follow a course plan:** Upload a PDF course plan with a numbered lecture table, track completed lectures, and study individual topics.
- **Review over time:** Rate generated flashcards and return to them when they are due for review.
- **Pick up where you left off:** Return to recent subject conversations and manage your study workspace through an account with email verification and password recovery.

### Study modes

| Mode | How it helps |
| --- | --- |
| **Tutor** | Explains a topic in structured sections with supporting sources. |
| **Quiz** | Creates practice questions with answers and reasoning. |
| **Flashcards** | Builds recall cards that can be rated and reviewed later. |
| **Mock exam** | Generates a 30-minute, 20-mark practice exam with model answers and marking guidance. |
| **Revision sheet** | Summarizes essentials and common mistakes. |
| **Concept map** | Shows relationships between concepts as a connected graph. |
| **Socratic** | Guides learning with a question and hint instead of immediately revealing the solution. |

## Why Curiosity?

Curiosity is built for studying a defined set of course materials. Claude and ChatGPT are broad assistants that can also work with documents and offer learning features; Curiosity's distinction is its dedicated, integrated workflow for a subject's sources, study activities, course plan, and review cards.

- **Course-specific context:** Retrieval focuses generation on uploaded material, making the workspace useful when a lecture or reading is the reference point.
- **Evidence in the workflow:** Source names, pages, and excerpts make it easier to check where an answer came from. For structured study activities, Curiosity checks that the supporting quotation appears in a retrieved passage.
- **Practice from the same sources:** The same library supports explanations, questions, flashcards, exams, and visual connections without rebuilding the study context for each activity.
- **Continuity across study sessions:** Subjects, conversations, lecture progress, and due cards provide a home for ongoing coursework.

Curiosity uses a language model as part of its pipeline; it is a focused application built around one, rather than a separate foundation model. Retrieval and quotation checks help make responses inspectable, but they do not guarantee that every explanation or interpretation is correct. Check important answers against the original material. Extracted text is required, and Word and PowerPoint files are presented as text-only reader copies.

## How it works

1. **Ingest:** Extract readable text from uploaded files and retain page information. Word documents and slide decks are converted into paginated text-only reader copies.
2. **Index:** Split text into overlapping passages and store document metadata and embeddings in ChromaDB.
3. **Retrieve:** Search the relevant documents for passages matching the question. Gemini embeddings provide semantic retrieval, with local keyword search available as a fallback.
4. **Generate:** Send retrieved passages and the study request to a model through Groq. The model is instructed to use the supplied evidence and indicate when it is insufficient.
5. **Study and verify:** Present the response or activity with references. Structured activities require supporting quotations to match the retrieved text; students can open sources to review the context themselves.

## Technology stack

| Layer | Technology | Role |
| --- | --- | --- |
| Frontend | React, Vite, JavaScript, CSS | Study desk, workspace, reader, and interactive activities |
| API | Python, FastAPI, Uvicorn | Authentication, document processing, retrieval, and study endpoints |
| Document processing | PyMuPDF, lxml, LangChain text splitters | Text extraction, Office reader copies, and passage chunking |
| Embeddings | Google Gemini (`gemini-embedding-001`) | Semantic representations for document and query retrieval |
| Retrieval | ChromaDB, local BM25 keyword search | Passage indexing and retrieval, including a keyword fallback |
| Generation | Groq API, `openai/gpt-oss-120b` by default | Source-grounded answers and structured study activities |
| Rendering and networking | React Markdown, remark-gfm, Axios, HTTPX | Formatted responses and API communication |

The generation model is configurable. Document text and questions used in the AI pipeline are sent to the configured external embedding and generation providers.
