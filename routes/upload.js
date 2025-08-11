import express from 'express';
import multer from 'multer';
import fs from 'fs';
import pdfParse from 'pdf-parse';
import * as XLSX from 'xlsx';
import { storeText } from '../utils/storage.js';

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

router.post('/', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file' });

    let text = '';
    const path = file.path;
    const name = file.originalname || 'unknown';

    if (file.mimetype === 'application/pdf' || name.endsWith('.pdf')) {
      try {
        const data = await pdfParse(fs.readFileSync(path));
        text = data.text;
      } catch (pdfError) {
        console.error('PDF parsing error:', pdfError.message);
        // Try alternative PDF parsing or fallback to raw text extraction
        try {
          // Fallback: read as binary and try to extract basic text
          const buffer = fs.readFileSync(path);
          const data = await pdfParse(buffer, { 
            max: 0, // no limit on pages
            version: 'v1.10.100' 
          });
          text = data.text;
        } catch (fallbackError) {
          console.error('PDF fallback failed:', fallbackError.message);
          throw new Error(`Could not parse PDF: ${pdfError.message}`);
        }
      }
    } else if (file.mimetype.startsWith('text') || name.endsWith('.txt') || name.endsWith('.md')) {
      text = fs.readFileSync(path, 'utf8');
    } else if (file.mimetype.includes('spreadsheet') || name.endsWith('.xlsx') || name.endsWith('.xls')) {
      const workbook = XLSX.readFile(path);
      workbook.SheetNames.forEach(sheet => {
        text += XLSX.utils.sheet_to_csv(workbook.Sheets[sheet]) + '\n';
      });
    } else {
      text = fs.readFileSync(path, 'utf8');
    }

    await storeText(text, { source: name });
    fs.unlinkSync(path);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to process file' });
  }
});

export default router;
