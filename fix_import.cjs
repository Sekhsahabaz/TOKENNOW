const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(/import \{ GoogleGenAI \} from '@google\/genai';\n/, '');

const firstImport = code.indexOf('import');
code = code.slice(0, firstImport) + "import { GoogleGenAI } from '@google/genai';\n" + code.slice(firstImport);

fs.writeFileSync('server.ts', code, 'utf8');
