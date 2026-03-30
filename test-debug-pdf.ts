import { extractPdf } from './src/extractors/pdf-extractor.js';
import { chunkText } from './src/chunker.js';
import { generateEmbedding } from './src/embedder.js';

const file = 'notlar/Algorithms/Michael T. Goodrich, Roberto Tamassia - Algorithm design and applications (2015, Wiley).pdf';

async function main() {
    console.log('=== Step 1: PDF Extraction ===');
    const result = await extractPdf(file);
    console.log('Text length:', result.text.length);
    console.log('Metadata:', JSON.stringify(result.metadata));

    console.log('\n=== Step 2: Chunking ===');
    const chunks = chunkText(result.text);
    console.log('Chunk count:', chunks.length);
    console.log('First chunk length:', chunks[0]?.length);
    console.log('Max chunk length:', Math.max(...chunks.map(c => c.length)));

    console.log('\n=== Step 3: Test single embedding ===');
    const embedding = await generateEmbedding(chunks[0]);
    console.log('Embedding length:', embedding.length);
    console.log('\n=== ALL OK ===');
}

main().catch(e => {
    console.error('FAILED with full error:');
    console.error(e);
});
