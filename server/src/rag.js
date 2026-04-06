const { ChatOpenAI, OpenAIEmbeddings } = require('@langchain/openai');
const { ChatPromptTemplate } = require('@langchain/core/prompts');
const { StringOutputParser } = require('@langchain/core/output_parsers');
const { pool } = require('./db');

// Lazy init so dotenv has loaded before these are constructed
function getEmbeddings() {
  return new OpenAIEmbeddings({
    modelName: 'text-embedding-3-small',
    openAIApiKey: process.env.OPENAI_API_KEY,
  });
}

function getLLM() {
  return new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.7,
    openAIApiKey: process.env.OPENAI_API_KEY,
  });
}

async function embedMessage(messageId, content) {
  try {
    const vectors = await getEmbeddings().embedDocuments([content]);
    await pool.query(
      `UPDATE messages SET embedding = $1 WHERE id = $2`,
      [`[${vectors[0].join(',')}]`, messageId]
    );
  } catch (err) {
    console.error('Embedding error:', err.message);
  }
}

async function semanticSearch(roomId, query, limit = 5) {
  const vectors = await getEmbeddings().embedDocuments([query]);
  const { rows } = await pool.query(
    `SELECT m.id, m.content, m.created_at, u.username
     FROM messages m
     JOIN users u ON m.user_id = u.id
     WHERE m.room_id = $1 AND m.embedding IS NOT NULL
     ORDER BY m.embedding <=> $2
     LIMIT $3`,
    [roomId, `[${vectors[0].join(',')}]`, limit]
  );
  return rows;
}

async function askAssistant(roomId, question) {
  const contextMessages = await semanticSearch(roomId, question, 8);
  const context = contextMessages.map((m) => `[${m.username}]: ${m.content}`).join('\n');

  const prompt = ChatPromptTemplate.fromMessages([
    ['system', `You are a helpful assistant in a chat room. Use the following conversation history as context to answer the user's question. Be concise.\n\nContext:\n{context}`],
    ['human', '{question}'],
  ]);

  const chain = prompt.pipe(getLLM()).pipe(new StringOutputParser());
  return chain.invoke({ context, question });
}

module.exports = { embedMessage, semanticSearch, askAssistant };
