// Not a test file: tests/python/test_catalogue_io.py runs it to compare the in-app import's row
// builder with movie-search.py's build_row on one shared fixture. Reads
// `{ movieId, details }` (details with credits/keywords appended) as JSON on stdin and prints the
// row as JSON.
import { buildImportRow } from '../tmdbRow';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk: string) => { input += chunk; });
process.stdin.on('end', () => {
  const { movieId, details } = JSON.parse(input) as { movieId: number; details: Parameters<typeof buildImportRow>[1] };
  process.stdout.write(JSON.stringify(buildImportRow(movieId, details)));
});
