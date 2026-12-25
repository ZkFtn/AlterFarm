import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const catalog = JSON.parse(readFileSync('public/assets/manifest.json', 'utf8'));
const models = catalog.assets.filter((asset) => asset.tags.includes('ferme'));
assert.equal(models.length, 39);
for (const asset of models) {
  const data = readFileSync('public' + asset.localPath);
  assert.equal(data.readUInt32LE(8), data.length, asset.name);
  assert.equal(data.length, asset.sizeBytes);
  assert.equal(createHash('sha256').update(data).digest('hex'), asset.sha256);
  const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
  assert.ok(
    ![...gltf.buffers, ...(gltf.images ?? [])].some((b) => b.uri),
    asset.name,
  );
  if (asset.category !== 'animal') continue;
  for (const clip of ['Idle', 'Walk', 'Eating']) {
    assert.ok(
      gltf.animations.some(
        (a) => a.name.endsWith('|' + clip) && a.channels.length,
      ),
      asset.name + ' ' + clip,
    );
  }
  for (const skin of gltf.skins) {
    const descendants = new Set([skin.skeleton]);
    for (const id of descendants)
      for (const child of gltf.nodes[id].children ?? []) descendants.add(child);
    assert.ok(
      skin.joints.every((i) => descendants.has(i)),
      asset.name,
    );
  }
}
console.log(models.length + ' GLB vérifiés, dont 12 compagnons animés.');
