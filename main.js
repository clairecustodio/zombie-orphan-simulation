
import * as THREE from 'three';

// 1. CREATE THE SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080e1c);

// 2. CAMERA
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.set(0, 3, 9);
camera.lookAt(0, 0, 0);

// 3. RENDERER
const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);

document
    .getElementById('simulation-container')
    .appendChild(renderer.domElement);

// 4. LIGHTING
const ambientLight = new THREE.AmbientLight(0xffffff, 2);
scene.add(ambientLight);

const pointLight = new THREE.PointLight(0x168cff, 40);
pointLight.position.set(0, 5, 5);
scene.add(pointLight);

// 5. PROCESS OBJECT CREATION
function createProcess(x, y, color) {

    const geometry = new THREE.SphereGeometry(0.65, 32, 32);

    const material = new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0.5,
        roughness: 0.3
    });

    const sphere = new THREE.Mesh(geometry, material);

    sphere.position.set(x, y, 0);

    scene.add(sphere);

    return sphere;
}
// 5.1 CREATE FLOATING 3D LABELS
function createLabel(text, color) {

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;

    const context = canvas.getContext('2d');

    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true
    });

    const sprite = new THREE.Sprite(material);

    sprite.scale.set(2.0, 0.4, 1);

    sprite.userData.canvas = canvas;
    sprite.userData.context = context;
    sprite.userData.texture = texture;

    updateLabel(sprite, text, color);

    scene.add(sprite);

    return sprite;
}


// UPDATE LABEL TEXT AND COLOR
function updateLabel(sprite, text, color) {

    const canvas = sprite.userData.canvas;
    const context = sprite.userData.context;
    const texture = sprite.userData.texture;

    context.clearRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = color;
    context.font = 'bold 42px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    context.fillText(text, canvas.width / 2, canvas.height / 2);

    texture.needsUpdate = true;
}


// 6. CREATE PROCESSES
const parent = createProcess(0, 1.5, 0x168cff);
const child1 = createProcess(-2, -1, 0x20c997);
const child2 = createProcess(2, -1, 0x20c997);

// Create the system process (hidden initially)
const systemProcess = createProcess(0, 1.5, 0xb56cff);
scene.remove(systemProcess);


// CREATE PROCESS LABELS
const parentLabel = createLabel('PARENT PROCESS', '#65b8ff');
const child1Label = createLabel('CHILD 1', '#20c997');
const child2Label = createLabel('CHILD 2', '#20c997');
const systemLabel = createLabel('SYSTEM PROCESS', '#b56cff');


 // POSITION LABELS BESIDE THE SPHERES
parentLabel.position.set(2.0, 1.5, 0);
child1Label.position.set(-3.6, -1.0, 0);
child2Label.position.set(3.6, -1.0, 0);
systemLabel.position.set(2.0, 1.5, 0);


// HIDE SYSTEM LABEL INITIALLY
scene.remove(systemLabel);

// 7. CONNECT PROCESSES
function createConnection(points) {

    const geometry = new THREE.BufferGeometry().setFromPoints(
        points.map(point => new THREE.Vector3(...point))
    );

    const material = new THREE.LineBasicMaterial({
        color: 0x65b8ff
    });

    const line = new THREE.Line(geometry, material);

    scene.add(line);

    return line;
}

const connection1 = createConnection([
    [0, 0.85, 0],
    [0, 0.1, 0],
    [-2, 0.1, 0],
    [-2, -0.35, 0]
]);

const connection2 = createConnection([
    [0, 0.85, 0],
    [0, 0.1, 0],
    [2, 0.1, 0],
    [2, -0.35, 0]
]);

// Create the system-to-child connection (hidden initially)
const systemConnection = createConnection([
    [0, 0.85, 0],
    [0, 0.1, 0],
    [2, 0.1, 0],
    [2, -0.35, 0]
]);

scene.remove(systemConnection);

// 8. PROCESS STATES
let child1State = 'running';
let parentState = 'running';
let child2State = 'running';

// 9. GET HTML ELEMENTS
const parentStatus = document.getElementById('parentStatus');
const childStatus = document.getElementById('childStatus');
const child2Status = document.getElementById('child2Status');
const explanation = document.getElementById('explanation');

const terminateBtn = document.getElementById('terminateBtn');
const waitBtn = document.getElementById('waitBtn');
const parentBtn = document.getElementById('parentBtn');
const resetBtn = document.getElementById('resetBtn');

const eventLog = document.getElementById('eventLog');

// 10. EVENT LOG FUNCTION
function addEvent(message) {

    const item = document.createElement('li');

    item.textContent = message;

    eventLog.appendChild(item);
}

// 11. TERMINATE CHILD 1
terminateBtn.addEventListener('click', () => {

    if (child1State !== 'running') {
        explanation.textContent =
            'Child 1 is no longer running. Reset to try again.';
        return;
    }

    child1State = 'zombie';

    child1.material.color.set(0xff4545);

    updateLabel(child1Label, 'ZOMBIE PROCESS', '#ff4545');

    childStatus.textContent = 'Child 1: Zombie';

    explanation.textContent =
        'Child 1 has finished execution, but its parent has not collected its exit status. It is now a Zombie Process.';

    addEvent('Child 1 terminated and became a zombie.');
});

// 12. PARENT CALLS WAIT()
waitBtn.addEventListener('click', () => {

    if (child1State !== 'zombie') {

        explanation.textContent =
            'There is no zombie to collect yet. First terminate Child 1.';

        return;
    }

    child1State = 'reaped';

    scene.remove(child1);
    scene.remove(connection1);

    scene.remove(child1Label);

    childStatus.textContent = 'Child 1: Reaped (Removed)';

    explanation.textContent =
        'The parent called wait() and collected Child 1 exit status. The zombie process entry has now been removed.';

    // Allow the parent to be terminated
    parentBtn.disabled = false;

    addEvent('Parent called wait() and collected Child 1 exit status.');
});

// 13. TERMINATE PARENT — ORPHAN PROCESS
parentBtn.addEventListener('click', () => {

    if (parentState !== 'running') {
        return;
    }

    if (child1State !== 'reaped') {
        explanation.textContent =
            'First collect Child 1 using wait().';
        return;
    }

    parentState = 'terminated';
    child2State = 'orphan';

    // Remove original parent
    scene.remove(parent);
    scene.remove(connection2);
    scene.remove(parentLabel);
    scene.add(systemLabel);

    // Add the system process as the new adopter
    scene.add(systemProcess);
    scene.add(systemConnection);

    parentStatus.textContent = 'Parent: Terminated';
    child2Status.textContent = 'Child 2: Orphan (Adopted by System)';

    explanation.textContent =
        'The parent has terminated while Child 2 is still running. Child 2 becomes an orphan and is adopted by the system process.';

    parentBtn.disabled = true;

    addEvent('Parent process terminated.');
    addEvent('Child 2 became an orphan.');
    addEvent('System process adopted Child 2.');
});

// 14. RESET SIMULATION
resetBtn.addEventListener('click', () => {

    child1State = 'running';
    parentState = 'running';
    child2State = 'running';

    // Restore original processes
    scene.add(parent);
    scene.add(child1);
    scene.add(child2);

    // Restore original connections
    scene.add(connection1);
    scene.add(connection2);
    scene.add(parentLabel);
    scene.add(child1Label);
    scene.add(child2Label);
    scene.remove(systemLabel);

updateLabel(parentLabel, 'PARENT PROCESS', '#65b8ff');
updateLabel(child1Label, 'CHILD 1', '#20c997');
updateLabel(child2Label, 'CHILD 2', '#20c997');

    // Remove system process
    scene.remove(systemProcess);
    scene.remove(systemConnection);

    // Restore original colors
    parent.material.color.set(0x168cff);
    child1.material.color.set(0x20c997);
    child2.material.color.set(0x20c997);

    // Restore status text
    parentStatus.textContent = 'Parent: Running';
    childStatus.textContent = 'Child 1: Running';
    child2Status.textContent = 'Child 2: Running';

    explanation.textContent =
        'The parent and both child processes are currently running. Terminate Child 1 to begin.';

    // Disable parent button again
    parentBtn.disabled = true;

    // Clear event log
    eventLog.innerHTML = '';
    addEvent('Simulation restarted.');

});

// 15. ANIMATION
function animate() {

    requestAnimationFrame(animate);

    if (parentState === 'running') {
        parent.rotation.y += 0.005;
    }

    if (child1State === 'running' || child1State === 'zombie') {
        child1.rotation.y += 0.005;
    }

    if (child2State !== 'terminated') {
        child2.rotation.y += 0.005;
    }

    if (parentState === 'terminated') {
        systemProcess.rotation.y += 0.005;
    }

    renderer.render(scene, camera);
}

animate();

// 16. WINDOW RESIZING
window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);

});
