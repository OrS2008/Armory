// Local QA only: forwards /osrm/* and /photon/* to the real services through curl
// (the local Workers runtime cannot use this environment's outbound proxy).
const http = require('http'), { execFile } = require('child_process');
const T = { '/photon/reverse': 'https://photon.komoot.io/reverse', '/trace/': 'https://valhalla1.openstreetmap.de/trace_attributes', '/osrm/': 'https://router.project-osrm.org/route/v1/driving/', '/photon/': 'https://photon.komoot.io/api/', '/kml/': 'https://www.google.com/maps/d/kml?mid=1bspXgBYQ2GWj_6rDdGrJhG81RQConHHm&forcekml=1', '/valhalla/': 'https://valhalla1.openstreetmap.de/route', '/nominatim/': 'https://nominatim.openstreetmap.org/search' };
http.createServer((req, res) => {
  // a stand-in logo (the real icon service is not reachable from the QA sandbox)
  if (req.url.startsWith('/logo')) { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABcklEQVR4nO2bQVbDMAxEUx7ngGPQBZyeLuAYcBG60sbYsVTJGcuZv0zy7JnxxF2k3jZCyJm5HDnZ18v7n/bZ6+/tEG1DJ7EY7jEqkCGDRhoviQ4idLCRxkuigggZ5EjjJd4gnrwCkOYj5ncFgDYveHQ8VJ9ZjNewvhLmBsxsftvs+kwBzG5esOh0b4LZUQeQZfUFrV5VANnMCxrd3QCymhd6+p9HTfz28xk+5vfrR/iYuw3IvvrCng/+CrRurLL6QssPG1C7uNrqCzVfbABaABoGUF5Y9f0XSn9sAFoAGgaAFoCGAaAFoGEAaAFoGABaAJp/ARz1zwwUpT82AC0ADQOoXVx1H6j5YgNaN1ZrQcsPG7B3c5UW7PkY9nF0xIfMEXRfgewt6OlX7QFZQ9DoVm+C2ULQ6uWvgOXhLC2w6DQ3YPYQrPpcZmb6jPbowrj2gFna4NHh3gTRIXjn54mRiEFKTntmqOS0p8ZazHhukJCTcwdIMYiRYfg05gAAAABJRU5ErkJggg==', 'base64')); }
  const k = Object.keys(T).find((p) => req.url.startsWith(p));
  if (!k) { res.writeHead(404); return res.end(); }
  const url = k === '/kml/' || k === '/valhalla/' || k === '/trace/' ? T[k] : T[k] + req.url.slice(k.length);
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const args = ['-sS', '--max-time', '40', '-A', req.headers['user-agent'] || 'HeyNav-QA', url];
    if (req.method === 'POST') args.push('-H', 'content-type: application/json', '--data-binary', '@-');
    const p = execFile('curl', args, { maxBuffer: 20e6 }, (err, out) => {
      res.writeHead(err ? 502 : 200, { 'content-type': k === '/kml/' ? 'text/xml' : 'application/json' }); res.end(err ? '{}' : out);
    });
    p.stdin.end(Buffer.concat(chunks));
  });
}).listen(8796, '127.0.0.1', () => console.log('relay on 8796'));
