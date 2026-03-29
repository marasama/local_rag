import { PDFParse } from 'pdf-parse';
import fs from 'node:fs/promises';

async function test() {
    const data = await fs.readFile('notlar/Veri Madenciliği/ebooksclub.org__Design_and_Implementation_of_Data_Mining_Tools.txt');
    try {
        console.log("constructor?");
        const parser = new PDFParse(); 
        console.log(parser);
    } catch(e) {
        console.error(e);
    }
}
test();
