import { Mesh, SphereGeometry } from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';

export class Explosions {
  constructor() {
    this.geometry = this._createGeometry();
    this.material = this._createMaterial();
    this.mesh = this._createMesh();
  }

  public geometry: SphereGeometry;

  public material: MeshBasicNodeMaterial;

  public mesh: Mesh;

  private _createGeometry() {
    const geometry = new SphereGeometry(1, 32, 32);

    return geometry;
  }

  private _createMaterial() {
    const material = new MeshBasicNodeMaterial({ color: 0x111111 });

    return material;
  }

  private _createMesh() {
    const mesh = new Mesh(this.geometry, this.material);
    mesh.castShadow = true;

    return mesh;
  }
}
