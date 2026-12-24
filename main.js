import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// EDIT: link opened by the Discord sign on the shelf in the 3D room
const LINKS = {
    discord: 'https://discord.com/users/1335545431702245438',
};

// EDIT: the name board on the left wall of the room.
// The sample name built into the GLB is hidden at runtime and redrawn with these two lines.
const WALL_SIGN = {
    name: 'ImGroot',
    title: 'Developer',
};

const popup = document.getElementById('popup');
const closePopupButton = document.getElementById('popup-exit-button');

const loading = document.getElementById('loading');
const loadingText = loading ? loading.querySelector('h2') : null;

const welcome = document.getElementById('welcome');
const closeWelcomeButton = document.getElementById('welcome-exit-button');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xFFFFFF);
const canvas = document.getElementById('portfolio-canvas');
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
};

const renderer = new THREE.WebGLRenderer({canvas: canvas, antialias: true});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const raycaster = new THREE.Raycaster();

// Clickable nodes inside public/portfolio_room.glb.
// Compared with spaces/dots/case stripped, because GLTFLoader rewrites node names.
const norm = (name) => (name || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
const clickable = new Map(
    ['Portfolio', 'Github', 'Discord', 'Backpack', 'Book', 'Cactus', 'Mug', 'Rubix Cube', 'Skateboard', 'Pokeball', 'Chair']
        .map(name => [norm(name), name])
);

const intersectObjects = [];

// Name board drawn over the blue poster on the wall (replaces the baked-in sample name)
function buildWallSign() {
    const sign = { x: -4.335, y: 4.825, z: 1.385, width: 1.63, height: 0.83 };
    const board = document.createElement('canvas');
    board.width = 1024;
    board.height = 512;
    const ctx = board.getContext('2d');
    const texture = new THREE.CanvasTexture(board);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    const draw = () => {
        ctx.fillStyle = '#5b91d5'; // same blue as the poster board (#1a48a9 linear ≈ #5b91d5 sRGB)
        ctx.fillRect(0, 0, board.width, board.height);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const hasTitle = WALL_SIGN.title.trim().length > 0;
        ctx.font = '700 150px "Pixelify Sans", "Jersey 15", sans-serif';
        ctx.fillText(WALL_SIGN.name, board.width / 2, hasTitle ? 195 : 262, board.width - 90);
        if (hasTitle) {
            ctx.font = '600 78px "Pixelify Sans", "Jersey 15", sans-serif';
            ctx.fillText(WALL_SIGN.title, board.width / 2, 365, board.width - 120);
        }
        texture.needsUpdate = true;
    };
    draw();
    if (document.fonts) {
        document.fonts.load('700 150px "Pixelify Sans"').then(draw).catch(() => {});
    }

    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(sign.width, sign.height),
        new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 })
    );
    mesh.position.set(sign.x, sign.y, sign.z);
    mesh.rotation.y = Math.PI / 2; // face into the room (+X)
    mesh.name = 'WallSign';
    return mesh;
}

// Discord mascot outline, traced from the attached logo (554×554 source, pixel coords, origin top-left).
const DISCORD_LOGO_PX = {
    size: 554,
    outer: [
        [220.28, 139.5], [225.89, 139.5], [236.5, 158.47], [253.5, 156.18], [280.5, 155.14], [317.5, 158.41],
        [318.99, 157.5], [327.43, 140.5], [329.5, 138.83], [367.5, 148.07], [404.87, 161.5], [417.86, 181.5],
        [431.75, 207.5], [444.71, 238.5], [452.75, 264.5], [457.79, 288.5], [460.79, 312.5], [461.73, 343.5],
        [460.19, 367.5], [458.5, 370.31], [433.5, 386.88], [409.5, 399.79], [383.5, 410.57], [366.5, 415.17],
        [363.15, 412.5], [346.24, 384.5], [375.5, 370.2], [375.76, 368.5], [369.5, 363.73], [352.5, 371.73],
        [327.5, 379.02], [303.5, 382.78], [279.5, 384], [253.5, 382.96], [230.5, 379.8], [204.5, 372.84],
        [184.5, 363.57], [177.64, 369.5], [187.73, 375.5], [207.8, 384.5], [192.89, 409.5], [187.5, 415.18],
        [168.5, 409.86], [144.5, 399.89], [123.5, 388.7], [95.66, 370.5], [93.8, 367.5], [93.26, 362.5],
        [92.28, 336.5], [93.21, 312.5], [96.14, 288.5], [101.3, 264.5], [109.27, 238.5], [118.1, 216.5],
        [131, 190.5], [143.97, 168.5], [150.65, 160.5], [189.5, 147.17],
    ],
    eyes: [
        { cx: 215.49, cy: 291.31, r: 34.36 },
        { cx: 338.5, cy: 291.3, r: 34.36 },
    ],
};

// 3D Discord sign mounted on the shelf board where the GitHub logo used to be.
// The board (GLB node "Github", material Link_Base) leans back 7.42°: its front face
// normal is (0.9916, 0.1293, 0) and the old logo sat centred at (-3.0150, 5.9146, -3.3056).
// The plaque is tilted to the same angle and its back is sunk 0.04 into the board,
// so it sits flush instead of standing upright in front of the tilted board.
const SIGN_MOUNT = {
    normal: { x: 0.9916, y: 0.1293 },   // shelf board front-face normal (leaning back)
    point: { x: -3.0150, y: 5.9146, z: -3.3056 }, // centre of the old logo on that face
};

function buildDiscordSign() {
    const group = new THREE.Group();
    group.name = 'Discord';

    const TILE = 0.575;                     // tile edge, world units (matches the old logo footprint)
    const THICK = 0.10;                     // plaque thickness
    const EMBED = 0.04;                     // how far the plaque back sinks into the shelf board
    const k = TILE / DISCORD_LOGO_PX.size;  // world units per source pixel
    const cx = DISCORD_LOGO_PX.size / 2;
    const cy = DISCORD_LOGO_PX.size / 2;

    const tile = new THREE.Mesh(
        new RoundedBoxGeometry(TILE, TILE, THICK, 3, 0.025),
        new THREE.MeshStandardMaterial({ color: 0x5865f2, roughness: 0.45, metalness: 0.05 })
    );
    group.add(tile);

    const shape = new THREE.Shape();
    DISCORD_LOGO_PX.outer.forEach(([px, py], i) => {
        const x = (px - cx) * k;
        const y = (cy - py) * k;
        if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
    shape.closePath();
    for (const eye of DISCORD_LOGO_PX.eyes) {
        const hole = new THREE.Path();
        hole.absarc((eye.cx - cx) * k, (cy - eye.cy) * k, eye.r * k, 0, Math.PI * 2, true);
        shape.holes.push(hole);
    }

    const logo = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, {
            depth: 0.045,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.006,
            bevelSegments: 1,
        }),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0 })
    );
    logo.position.z = THICK / 2 - 0.004; // back of the extrusion buried 0.012 in the plaque face
    group.add(logo);

    group.traverse(child => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });

    // Seat the plaque on the leaning board face: centre = mount point + (THICK/2 - EMBED) along the normal.
    const nLen = Math.hypot(SIGN_MOUNT.normal.x, SIGN_MOUNT.normal.y);
    const nx = SIGN_MOUNT.normal.x / nLen, ny = SIGN_MOUNT.normal.y / nLen;
    const offset = THICK / 2 - EMBED;
    group.position.set(
        SIGN_MOUNT.point.x + nx * offset,
        SIGN_MOUNT.point.y + ny * offset,
        SIGN_MOUNT.point.z
    );

    // local +Z -> board normal: first turn the tile to face into the room (+X), then lean it
    // back around world Z by the board's tilt (7.42°).
    const lean = Math.atan2(ny, nx);
    const qFace = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const qLean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lean);
    group.quaternion.multiplyQuaternions(qLean, qFace);
    return group;
}

const loader = new GLTFLoader();
loader.load(
    './public/portfolio_room.glb',
    function(glb){
        glb.scene.traverse(child=>{
            const key = norm(child.name);
            if (key === 'text' || key === 'text001') {
                child.visible = false; // old name baked into the GLB
                return;
            }
            if (child.isMesh && child.material && child.material.name === 'Link_Github') {
                child.visible = false; // old GitHub logo on the shelf sign
                return;
            }
            if (clickable.has(key)) {
                intersectObjects.push(child);
            }
            if(child.isMesh){
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        const discordSign = buildDiscordSign();
        glb.scene.add(discordSign);
        intersectObjects.push(discordSign);
        glb.scene.add(buildWallSign());
        scene.add(glb.scene);
        setupLights();
        loading.classList.add('hidden');
    },
    function(xhr){
        if(loadingText && xhr.total > 0 && Number.isFinite(xhr.total)){
            const percent = Math.round((xhr.loaded / xhr.total) * 100);
            loadingText.textContent = `Loading... ${percent}%`;
        }
    },
    function(error){
        console.error('Failed to load 3D model:', error);
        if(loadingText){
            loadingText.textContent = 'Failed to load. Please refresh.';
        }
    }
);

function setupLights(){
    const ambientLight = new THREE.AmbientLight(0xd0d0ff, 0.3);
    scene.add(ambientLight);

    const sun = new THREE.DirectionalLight(0xFFFFeb, 1.5);
    sun.position.set(15, 25, 10);
    sun.castShadow = true;

    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 50;
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.bias = -0.001;

    scene.add(sun);

    const fillLight = new THREE.DirectionalLight(0xddefff, 0.5);
    fillLight.position.set(-8, 12, 0);
    scene.add(fillLight);
}

const camera = new THREE.PerspectiveCamera(
    45,
    sizes.width / sizes.height,
    0.1,
    1000
);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minPolarAngle = Math.PI / 4;
controls.maxPolarAngle = Math.PI / 2;
controls.minAzimuthAngle = 0;
controls.maxAzimuthAngle = Math.PI / 2;
controls.minDistance = 10;
controls.maxDistance = 30;

camera.position.x = 14.7;
camera.position.y = 8.2;
camera.position.z = 6.1;

if(sizes.width < 800){
    camera.position.x = 25;
    camera.position.y = 8;
    camera.position.z = 15;
    controls.maxDistance = 30;
    controls.minDistance = 5;
}

controls.target.set(-1, 3, -1.5);
controls.update();

// GSAP Animations
function jumpObject(object) {
    gsap.timeline()
        .to(object.position, {
            y: object.position.y + 0.5,
            duration: 0.3,
            ease: "power2.out"
        })
        .to(object.position, {
            y: object.position.y,
            duration: 0.3,
            ease: "bounce.out"
        });
}

function spinObject(object) {
    gsap.to(object.rotation, {
        y: object.rotation.y + Math.PI * 2,
        duration: 1,
        ease: "power2.inOut"
    });
}

function onResize(){
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;
    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    renderer.setSize(sizes.width, sizes.height);
}
window.addEventListener("resize", onResize);

function handleClick(clientX, clientY){
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(new THREE.Vector2(x, y), camera);

    const intersects = raycaster.intersectObjects(intersectObjects, true);
    if (intersects.length === 0) return;

    let obj = intersects[0].object;
    let key = null;
    while (obj && !key) {
        key = clickable.get(norm(obj.name)) || null;
        if (!key) obj = obj.parent;
    }
    if (!key) return;

    if (key === "Portfolio") {
        popup.classList.remove("hidden");
    } else if (key === "Discord" || key === "Github") {
        // Github = the shelf sign board the Discord tile sits on
        window.open(LINKS.discord, '_blank', 'noopener');
    } else if (key === "Chair") {
        spinObject(obj);
    } else {
        jumpObject(obj);
    }
}

// A tap = pointerdown + pointerup within 6px; anything larger is an orbit drag.
let pointerStart = null;

window.addEventListener("pointerdown", (event) => {
    if (event.target !== canvas) return;   // clicks on popups/UI never reach the 3D scene
    pointerStart = { x: event.clientX, y: event.clientY };
});

window.addEventListener("pointerup", (event) => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (dx * dx + dy * dy > 36) return;
    handleClick(event.clientX, event.clientY);
});

closePopupButton.addEventListener("click", () => {
    popup.classList.add('hidden');
});

closeWelcomeButton.addEventListener("click", () => {
    welcome.classList.add('hidden');
});

function animate(){
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}
animate();
