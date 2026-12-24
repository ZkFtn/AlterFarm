import {
  Color3,
  Mesh,
  StandardMaterial,
  VertexData,
  type Scene,
} from '@babylonjs/core';

// One vertex-colour batch per rigid piece. Dimensions are full extents in metres.
const box = VertexData.CreateBox({ size: 1 });
const round = VertexData.CreateSphere({ segments: 2, diameter: 1 });
const pillar = VertexData.CreateCylinder({
  height: 1,
  diameter: 1,
  tessellation: 16,
});
const spire = VertexData.CreateCylinder({
  height: 1,
  diameterBottom: 1,
  diameterTop: 0,
  tessellation: 5,
});
const jewel = VertexData.CreatePolyhedron({ type: 1, size: 0.5 });
const petal = VertexData.CreatePolyhedron({ type: 2, size: 0.45, flat: false });
const blade = VertexData.CreatePolyhedron({ type: 0, size: 0.4 });
const hoop = VertexData.CreateTorus({
  diameter: 1,
  thickness: 0.055,
  tessellation: 40,
});

export class Atelier {
  private points: number[] = [];
  private indices: number[] = [];
  private colors: number[] = [];
  private normals: number[] = [];
  private shape(
    data: VertexData,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    pitch = 0,
  ) {
    const p = data.positions!,
      n = data.normals!,
      offset = this.points.length / 3;
    const a = Math.cos(angle),
      b = Math.sin(angle),
      u = Math.cos(pitch),
      v = Math.sin(pitch);
    const color = Color3.FromHexString(c);
    for (let i = 0; i < p.length; i += 3) {
      const X = p[i] * w,
        Y = p[i + 1] * h,
        Z = p[i + 2] * d;
      const t = Y * u - Z * v;
      this.points.push(x + X * a - t * b, y + X * b + t * a, z + Y * v + Z * u);
      const nx = n[i] / w,
        ny = n[i + 1] / h,
        nz = n[i + 2] / d;
      const l = Math.hypot(nx, ny, nz) || 1,
        r = ny * u - nz * v;
      this.normals.push(
        (nx * a - r * b) / l,
        (nx * b + r * a) / l,
        (ny * v + nz * u) / l,
      );
      const shade = 0.91 + 0.16 * p[i + 1];
      this.colors.push(color.r * shade, color.g * shade, color.b * shade, 1);
    }
    for (const i of Array.from(data.indices!)) this.indices.push(offset + i);
  }
  petal = this.shape.bind(this, petal);
  blade = this.shape.bind(this, blade);
  box = this.shape.bind(this, box);
  oval = this.shape.bind(this, round);
  drum = this.shape.bind(this, pillar);
  cone = this.shape.bind(this, spire);
  gem = this.shape.bind(this, jewel);
  ring = this.shape.bind(this, hoop);
  bake(scene: Scene, name: string) {
    const mesh = new Mesh(name, scene),
      data = new VertexData();
    data.positions = this.points;
    data.normals = this.normals;
    data.indices = this.indices;
    data.colors = this.colors;
    data.applyToMesh(mesh);
    let mat = scene.getMaterialByName('gouache');
    if (!mat) {
      const paint = new StandardMaterial('gouache', scene);
      paint.specularColor = Color3.Black();
      mat = paint;
    }
    mesh.material = mat;
    mesh.receiveShadows = true;
    mesh.isPickable = false;
    return mesh;
  }
}
