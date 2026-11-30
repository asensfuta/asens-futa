import { createWorker } from "tesseract.js";
const worker = await createWorker("eng");
const { data } = await worker.recognize(process.argv[2] ?? "/tmp/test-id.png");
console.log(data.text);
await worker.terminate();
