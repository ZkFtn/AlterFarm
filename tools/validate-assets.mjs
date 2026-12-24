import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const manifestPath = path.join(rootDir, 'public', 'assets', 'manifest.json');
const budgetsPath = path.join(rootDir, 'src', 'data', 'budgets.json');

const VALID_REALITIES = new Set(['normal', 'auralithe', 'prism', 'shared']);
const VALID_CATEGORIES = new Set([
  'building',
  'crop',
  'animal',
  'tree',
  'prop',
  'character',
  'texture',
  'audio',
]);
const VALID_STATUSES = new Set([
  'proposed',
  'acquired',
  'validated',
  'integrated',
  'missing',
]);

const REQUIRED_FIELDS = [
  'assetId',
  'logicalId',
  'realityId',
  'category',
  'name',
  'sourceUrl',
  'author',
  'license',
  'attribution',
  'licenseEvidencePath',
  'originalFilename',
  'localPath',
  'sha256',
  'sizeBytes',
  'triangleCount',
  'textureSizes',
  'bounds',
  'scale',
  'origin',
  'animations',
  'lodPaths',
  'tags',
  'status',
  'notes',
];

function fail(message, errors) {
  errors.push(message);
}

function main() {
  if (!fs.existsSync(manifestPath)) {
    console.error(`[assets:validate] Manifest introuvable : ${manifestPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(budgetsPath)) {
    console.error(`[assets:validate] Budgets introuvables : ${budgetsPath}`);
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const budgets = JSON.parse(fs.readFileSync(budgetsPath, 'utf8'));
  const errors = [];
  const warnings = [];
  const seenIds = new Set();
  const statusCounts = {
    proposed: 0,
    acquired: 0,
    validated: 0,
    integrated: 0,
    missing: 0,
  };

  if (!Array.isArray(manifest.assets)) {
    fail('manifest.assets doit être un tableau.', errors);
  } else {
    for (const [index, asset] of manifest.assets.entries()) {
      const label = asset?.assetId || `assets[${index}]`;
      for (const field of REQUIRED_FIELDS) {
        if (!(field in asset)) {
          fail(`${label}: champ requis manquant (${field})`, errors);
        }
      }

      if (seenIds.has(asset.assetId)) {
        fail(`${label}: assetId dupliqué`, errors);
      }
      seenIds.add(asset.assetId);

      if (!VALID_REALITIES.has(asset.realityId)) {
        fail(`${label}: realityId invalide (${asset.realityId})`, errors);
      }
      if (!VALID_CATEGORIES.has(asset.category)) {
        fail(`${label}: category invalide (${asset.category})`, errors);
      }
      if (!VALID_STATUSES.has(asset.status)) {
        fail(`${label}: status invalide (${asset.status})`, errors);
      } else {
        statusCounts[asset.status] += 1;
      }

      if (typeof asset.localPath === 'string' && /^https?:\/\//i.test(asset.localPath)) {
        fail(`${label}: localPath ne doit pas être une URL distante (${asset.localPath})`, errors);
      }

      // Check local file existence & license evidence when asset is validated or integrated
      if (asset.status === 'validated' || asset.status === 'integrated') {
        if (!asset.localPath) {
          fail(`${label}: localPath obligatoire pour le statut ${asset.status}`, errors);
        } else {
          const fullLocalPath = path.join(rootDir, 'public', asset.localPath.replace(/^\//, ''));
          if (!fs.existsSync(fullLocalPath)) {
            fail(`${label}: fichier local introuvable (${asset.localPath})`, errors);
          }
        }
        if (!asset.licenseEvidencePath) {
          warnings.push(`${label}: licenseEvidencePath manquant pour statut ${asset.status}`);
        }
      }

      // Check triangle and texture budgets if provided
      if (typeof asset.triangleCount === 'number') {
        const limit =
          asset.category === 'building'
            ? budgets.mvpTargets.maxTrianglesPerBuilding
            : budgets.mvpTargets.maxTrianglesPerProp;
        if (asset.triangleCount > limit) {
          warnings.push(`${label}: ${asset.triangleCount} triangles dépasse la cible (${limit})`);
        }
      }
      if (Array.isArray(asset.textureSizes)) {
        const maxTex = asset.tags?.includes('hero')
          ? budgets.mvpTargets.maxTextureSizeHero
          : budgets.mvpTargets.maxTextureSizeProp;
        for (const size of asset.textureSizes) {
          if (size > maxTex) {
            fail(`${label}: texture ${size}px dépasse le budget max (${maxTex}px)`, errors);
          }
        }
      }
    }
  }

  console.log('[assets:validate] Résumé du catalogue ALTERFARM');
  console.log(`  Entrées totales : ${manifest.assets.length}`);
  console.log(
    `  Statuts : proposed=${statusCounts.proposed}, acquired=${statusCounts.acquired}, validated=${statusCounts.validated}, integrated=${statusCounts.integrated}, missing=${statusCounts.missing}`,
  );

  if (warnings.length > 0) {
    console.log('\nAvertissements :');
    for (const w of warnings) {
      console.log(`  - ${w}`);
    }
  }

  if (errors.length > 0) {
    console.error('\nErreurs de validation :');
    for (const e of errors) {
      console.error(`  - ${e}`);
    }
    process.exit(1);
  }

  console.log('\n[assets:validate] OK — manifeste conforme au schéma P0.');
}

main();
