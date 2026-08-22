// --- Global Variables & State ---
let activeColor = null; // null = build mode off, allowing click interactions
let doorOpen = false;
let window1Open = false;
let window2Open = false;

// Drawing Canvas Variables
let drawingCanvas, context;

const scene = document.querySelector('a-scene');
const panoSky = document.getElementById('pano-sky');
const panoLabel = document.getElementById('pano-label');
const propsContainer = document.getElementById('props-container');

// Tab Configuration Storage
const tabImages = {
  classroom: 'https://upload.wikimedia.org/wikipedia/commons/e/ec/Indoor_panorama_of_the_Guilin_Luzhai_Library.jpg',
  puydesancy: 'puydesancy.jpg',
  space: 'https://upload.wikimedia.org/wikipedia/commons/e/e2/ESO_Milky_Way.jpg',
  sunset: 'https://upload.wikimedia.org/wikipedia/commons/b/b4/Grand_Canal_Sunset_360_Panorama.jpg',
  location: ''
};
let currentActiveTab = 'classroom';

// --- Initialization ---
window.addEventListener('DOMContentLoaded', () => {
  buildRealisticClassroom();
});

// --- Player Movement Component ---
AFRAME.registerComponent('player-movement', {
  schema: { speed: {type: 'number', default: 4.5}, jumpForce: {type: 'number', default: 7.5} },
  init: function () {
    this.keys = {};
    this.velocity = new THREE.Vector3();
    this.position = this.el.object3D.position;
    this.isGrounded = true;
    this.baseHeight = 1.6;

    window.addEventListener('keydown', (e) => { this.keys[e.code] = true; });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
  },
  tick: function (t, dt) {
    if (!dt) return;
    const delta = dt / 1000;
    const cameraEl = document.getElementById('camera');
    const rotation = cameraEl.object3D.rotation;

    const moveDir = new THREE.Vector3();
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveDir.z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveDir.z += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveDir.x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveDir.x += 1;

    moveDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.y);
    moveDir.normalize();

    this.position.x += moveDir.x * this.data.speed * delta;
    this.position.z += moveDir.z * this.data.speed * delta;

    if ((this.keys['Space'] || this.keys['KeyJ']) && this.isGrounded) {
      this.velocity.y = this.data.jumpForce;
      this.isGrounded = false;
    }

    if (!this.isGrounded) {
      this.velocity.y -= 18 * delta;
      this.position.y += this.velocity.y * delta;

      if (this.position.y <= this.baseHeight) {
        this.position.y = this.baseHeight;
        this.velocity.y = 0;
        this.isGrounded = true;
      }
    }
  }
});

// --- Panorama Switcher & Preset Handlers ---
function changePresetPano(presetName) {
  if (propsContainer.children.length === 0) {
    buildRealisticClassroom();
  }

  if (presetName === 'classroom') {
    currentActiveTab = 'classroom';
    document.getElementById('env-select').value = 'classroom';
    applyCustomSky(tabImages['classroom'], 'Realistic Virtual Classroom');
    return;
  }

  if (presetName === 'location') {
    const locationName = prompt("Enter any real-world place or landmark (e.g., 'Times Square, New York'):", "Times Square, New York");
    if (locationName) {
      const encodedLoc = encodeURIComponent(locationName + " 360 panorama equirectangular photosphere");
      const freePanoUrl = `https://image.pollinations.ai/prompt/${encodedLoc}?width=2048&height=1024&nologo=true`;
      tabImages['location'] = freePanoUrl;
      currentActiveTab = 'location';
      applyCustomSky(freePanoUrl, `Outside View: ${locationName}`);
    } else {
      document.getElementById('env-select').value = currentActiveTab;
    }
    return;
  }

  currentActiveTab = presetName;
  document.getElementById('env-select').value = presetName;
  
  if (presetName === 'puydesancy') {
    applyCustomSky('puydesancy.jpg', 'Outside View: Puy de Sancy, France');
  } else if (presetName === 'space') {
    applyCustomSky('https://upload.wikimedia.org/wikipedia/commons/e/e2/ESO_Milky_Way.jpg', 'Outside View: Milky Way Galaxy');
  } else if (presetName === 'sunset') {
    applyCustomSky('https://upload.wikimedia.org/wikipedia/commons/b/b4/Grand_Canal_Sunset_360_Panorama.jpg', 'Outside View: Sunset Beach');
  }
}

function applyCustomSky(imgSource, labelText) {
  panoSky.setAttribute('src', imgSource);
  panoLabel.setAttribute('value', labelText);
}

// --- Enhanced Realistic Classroom Construction with Open Windows & Doorway ---
function buildRealisticClassroom() {
  // 1. Modern Architectural Floor
  const floor = document.createElement('a-plane');
  floor.setAttribute('position', '0 0 0');
  floor.setAttribute('rotation', '-90 0 0');
  floor.setAttribute('width', '12');
  floor.setAttribute('height', '12');
  floor.setAttribute('material', 'color: #3e2723; roughness: 0.4; metalness: 0.1');
  floor.setAttribute('class', 'clickable');
  propsContainer.appendChild(floor);

  // 2. Elegant Modern Ceiling
  const ceiling = document.createElement('a-plane');
  ceiling.setAttribute('position', '0 5 0');
  ceiling.setAttribute('rotation', '90 0 0');
  ceiling.setAttribute('width', '12');
  ceiling.setAttribute('height', '12');
  ceiling.setAttribute('material', 'color: #f8fafc; roughness: 0.9');
  propsContainer.appendChild(ceiling);

  // Soft Interior Lighting
  const ambientLight = document.createElement('a-light');
  ambientLight.setAttribute('type', 'ambient');
  ambientLight.setAttribute('color', '#ffffff');
  ambientLight.setAttribute('intensity', '0.7');
  propsContainer.appendChild(ambientLight);

  const overheadLight = document.createElement('a-light');
  overheadLight.setAttribute('type', 'point');
  overheadLight.setAttribute('position', '0 4.5 0');
  overheadLight.setAttribute('intensity', '0.8');
  overheadLight.setAttribute('distance', '12');
  propsContainer.appendChild(overheadLight);

  const wallMat = 'color: #f1f5f9; roughness: 0.8; metalness: 0.05';

  // 3. Solid Back Wall
  const backWall = document.createElement('a-box');
  backWall.setAttribute('position', '0 2.5 -6');
  backWall.setAttribute('scale', '12 5 0.2');
  backWall.setAttribute('material', wallMat);
  propsContainer.appendChild(backWall);

  // 4. Front Wall with Open Doorway Frame
  const frontLeft = document.createElement('a-box');
  frontLeft.setAttribute('position', '-4.5 2.5 6');
  frontLeft.setAttribute('scale', '3 5 0.2');
  frontLeft.setAttribute('material', wallMat);
  propsContainer.appendChild(frontLeft);

  const frontTop = document.createElement('a-box');
  frontTop.setAttribute('position', '-1.5 4.25 6');
  frontTop.setAttribute('scale', '3 1.5 0.2');
  frontTop.setAttribute('material', wallMat);
  propsContainer.appendChild(frontTop);

  const frontRight = document.createElement('a-box');
  frontRight.setAttribute('position', '2 2.5 6');
  frontRight.setAttribute('scale', '8 5 0.2');
  frontRight.setAttribute('material', wallMat);
  propsContainer.appendChild(frontRight);

  // 5. Interactive Door Placed Inside the Door Frame Opening
  const doorPivot = document.createElement('a-entity');
  doorPivot.setAttribute('id', 'door-pivot');
  doorPivot.setAttribute('position', '-3 1.75 6');
  
  const doorPanel = document.createElement('a-box');
  doorPanel.setAttribute('position', '0.75 0 0');
  doorPanel.setAttribute('scale', '1.5 3.5 0.08');
  doorPanel.setAttribute('material', 'color: #334155; roughness: 0.3; metalness: 0.4');
  doorPanel.setAttribute('class', 'clickable');
  doorPanel.setAttribute('onclick', 'toggleDoor()');
  
  const doorHandle = document.createElement('a-sphere');
  doorHandle.setAttribute('position', '1.3 0 0.05');
  doorHandle.setAttribute('scale', '0.06 0.06 0.06');
  doorHandle.setAttribute('material', 'color: #cbd5e1; metalness: 0.9; roughness: 0.1');
  doorPanel.appendChild(doorHandle);
  
  doorPivot.appendChild(doorPanel);
  propsContainer.appendChild(doorPivot);

  // 6. Left and Right Walls with Open Windows (Holes to view the 360 sky outside)
  [-6, 6].forEach((x, i) => {
    const isLeft = x < 0;
    
    const wallBottom = document.createElement('a-box');
    wallBottom.setAttribute('position', `${x} 0.75 0`);
    wallBottom.setAttribute('scale', '0.2 1.5 12');
    wallBottom.setAttribute('material', wallMat);
    propsContainer.appendChild(wallBottom);

    const wallTop = document.createElement('a-box');
    wallTop.setAttribute('position', `${x} 4.25 0`);
    wallTop.setAttribute('scale', '0.2 1.5 12');
    wallTop.setAttribute('material', wallMat);
    propsContainer.appendChild(wallTop);

    const wallFront = document.createElement('a-box');
    wallFront.setAttribute('position', `${x} 2.5 4.5`);
    wallFront.setAttribute('scale', '0.2 2 3');
    wallFront.setAttribute('material', wallMat);
    propsContainer.appendChild(wallFront);

    const wallBack = document.createElement('a-box');
    wallBack.setAttribute('position', `${x} 2.5 -4.5`);
    wallBack.setAttribute('scale', '0.2 2 3');
    wallBack.setAttribute('material', wallMat);
    propsContainer.appendChild(wallBack);

    const winGlass = document.createElement('a-box');
    winGlass.setAttribute('id', `window-${i+1}`);
    winGlass.setAttribute('position', `${isLeft ? -5.9 : 5.9} 2.5 0`);
    winGlass.setAttribute('scale', '0.03 2 3');
    winGlass.setAttribute('material', 'color: #38bdf8; opacity: 0.15; transparent: true; roughness: 0.1');
    winGlass.setAttribute('class', 'clickable');
    winGlass.setAttribute('onclick', `toggleWindow(${i+1})`);
    propsContainer.appendChild(winGlass);
  });

  // 7. Sleek Ergonomic Teacher Podium / Desk
  const teacherDesk = document.createElement('a-entity');
  teacherDesk.setAttribute('position', '0 0 -4.5');
  
  const tTop = document.createElement('a-box');
  tTop.setAttribute('position', '0 0.75 0');
  tTop.setAttribute('scale', '2.2 0.06 1.0');
  tTop.setAttribute('material', 'color: #1e293b; roughness: 0.5; metalness: 0.2');
  teacherDesk.appendChild(tTop);

  [-1.0, 1.0].forEach(x => {
    [-0.4, 0.4].forEach(z => {
      const leg = document.createElement('a-cylinder');
      leg.setAttribute('position', `${x} 0.375 ${z}`);
      leg.setAttribute('radius', '0.025');
      leg.setAttribute('height', '0.75');
      leg.setAttribute('material', 'color: #475569; metalness: 0.8; roughness: 0.2');
      teacherDesk.appendChild(leg);
    });
  });
  propsContainer.appendChild(teacherDesk);

  // 8. Interactive Smart Whiteboard
  drawingCanvas = document.createElement('canvas');
  drawingCanvas.width = 1536;
  drawingCanvas.height = 768;
  context = drawingCanvas.getContext('2d');
  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, drawingCanvas.width, drawingCanvas.height);
  context.fillStyle = '#0f172a';
  context.font = '50px sans-serif';
  context.fillText('Interactive Smart Board — Click to Draw', 380, 380);

  const whiteBoard = document.createElement('a-box');
  whiteBoard.setAttribute('position', '0 2.8 -5.88');
  whiteBoard.setAttribute('scale', '5.5 2.8 0.04');
  whiteBoard.setAttribute('material', `src: ${drawingCanvas.toDataURL()}; roughness: 0.2`);
  whiteBoard.setAttribute('class', 'clickable');
  
  whiteBoard.addEventListener('click', (e) => {
    if (activeColor !== null) return;
    const intersection = e.detail.intersection;
    if (intersection && intersection.uv) {
      const uv = intersection.uv;
      const x = uv.x * drawingCanvas.width;
      const y = (1 - uv.y) * drawingCanvas.height;
      
      context.fillStyle = '#0ea5e9';
      context.beginPath();
      context.arc(x, y, 12, 0, Math.PI * 2);
      context.fill();
      
      whiteBoard.setAttribute('material', `src: ${drawingCanvas.toDataURL()}`);
    }
  });
  propsContainer.appendChild(whiteBoard);

  // 9. Modern Student Workstations
  const studentSpots = [
    { x: -2.2, z: -1.5 },
    { x: 2.2, z: -1.5 },
    { x: -2.2, z: 0.8 },
    { x: 2.2, z: 0.8 }
  ];

  studentSpots.forEach(pos => {
    const studentGroup = document.createElement('a-entity');
    studentGroup.setAttribute('position', `${pos.x} 0 ${pos.z}`);

    const sTop = document.createElement('a-box');
    sTop.setAttribute('position', '0 0.65 0');
    sTop.setAttribute('scale', '1.3 0.05 0.8');
    sTop.setAttribute('material', 'color: #334155; roughness: 0.4');
    sTop.setAttribute('class', 'clickable');
    studentGroup.appendChild(sTop);

    const laptopBase = document.createElement('a-box');
    laptopBase.setAttribute('position', '0 0.68 -0.15');
    laptopBase.setAttribute('scale', '0.4 0.015 0.3');
    laptopBase.setAttribute('material', 'color: #cbd5e1; metalness: 0.9; roughness: 0.1');
    studentGroup.appendChild(laptopBase);

    const laptopScreen = document.createElement('a-box');
    laptopScreen.setAttribute('position', '0 0.2 -0.14');
    laptopScreen.setAttribute('rotation', '-25 0 0');
    laptopScreen.setAttribute('scale', '0.4 0.28 0.01');
    laptopScreen.setAttribute('material', 'color: #0f172a; emissive: #0284c7; emissiveIntensity: 0.3');
    laptopBase.appendChild(laptopScreen);

    const seat = document.createElement('a-box');
    seat.setAttribute('position', '0 0.42 0.7');
    seat.setAttribute('scale', '0.5 0.05 0.5');
    seat.setAttribute('material', 'color: #0f172a; roughness: 0.9');
    seat.setAttribute('class', 'clickable');
    studentGroup.appendChild(seat);

    const backrest = document.createElement('a-box');
    backrest.setAttribute('position', '0 0.75 0.92');
    backrest.setAttribute('scale', '0.5 0.55 0.04');
    backrest.setAttribute('material', 'color: #0f172a; roughness: 0.9');
    backrest.setAttribute('class', 'clickable');
    studentGroup.appendChild(backrest); // Fixed recursive bug here!

    propsContainer.appendChild(studentGroup);
  });
}

// --- Interactive Elements (Door & Windows) ---
// 5. Interactive Door Placed Inside the Door Frame Opening
  const doorPivot = document.createElement('a-entity');
  doorPivot.setAttribute('id', 'door-pivot');
  doorPivot.setAttribute('position', '-3 1.75 6');
  
  const doorPanel = document.createElement('a-box');
  doorPanel.setAttribute('position', '0.75 0 0');
  doorPanel.setAttribute('scale', '1.5 3.5 0.08');
  doorPanel.setAttribute('material', 'color: #334155; roughness: 0.3; metalness: 0.4');
  doorPanel.setAttribute('class', 'clickable');
  
  // Attach proper event listener for click interaction
  doorPanel.addEventListener('click', () => {
    toggleDoor();
  });
  
  const doorHandle = document.createElement('a-sphere');
  doorHandle.setAttribute('position', '1.3 0 0.05');
  doorHandle.setAttribute('scale', '0.06 0.06 0.06');
  doorHandle.setAttribute('material', 'color: #cbd5e1; metalness: 0.9; roughness: 0.1');
  doorPanel.appendChild(doorHandle);
  
  doorPivot.appendChild(doorPanel);
  propsContainer.appendChild(doorPivot);

function toggleWindow(winNum) {
  if (activeColor !== null) return;
  const winEl = document.getElementById(`window-${winNum}`);
  if (!winEl) return;

  if (winNum === 1) {
    window1Open = !window1Open;
    winEl.setAttribute('animation', `property: position; to: -5.9 2.5 ${window1Open ? 2 : 0}; dur: 400; easing: easeInOutQuad`);
  } else {
    window2Open = !window2Open;
    winEl.setAttribute('animation', `property: position; to: 5.9 2.5 ${window2Open ? -2 : 0}; dur: 400; easing: easeInOutQuad`);
  }
}

// --- Media Upload / AI Prompt Handler ---
function openMediaPromptModal() {
  const choice = prompt("Choose a 360 Background Option:\n1. Type 'file' to upload an image\n2. Type 'ai' to generate via AI Prompt\n3. Paste any direct 360 Image URL");
  if (!choice) return;
  const lowerChoice = choice.trim().toLowerCase();
  if (lowerChoice === 'file') {
    document.getElementById('local-file-input').click();
  } else if (lowerChoice === 'ai') {
    const aiPrompt = prompt("Enter a description for your AI-generated 360 landscape:", "Photorealistic view of a fantasy mountain range");
    if (aiPrompt) {
      const encodedPrompt = encodeURIComponent(aiPrompt + " 360 panorama equirectangular");
      applyCustomSky(`https://image.pollinations.ai/prompt/${encodedPrompt}?width=2048&height=1024&nologo=true`, `AI 360: "${aiPrompt}"`);
    }
  } else {
    applyCustomSky(choice, "Custom 360 Image URL");
  }
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      applyCustomSky(e.target.result, `Local File: ${file.name}`);
    };
    reader.readAsDataURL(file);
  }
}

// --- Build Mode & Voxel Management ---
function toggleBuildMode(slotNum) {
  activeColor = null;
  document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
  document.getElementById(`slot-${slotNum}`).classList.add('selected');
}

function selectBlock(color, slotNum) {
  activeColor = color;
  document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
  document.getElementById(`slot-${slotNum}`).classList.add('selected');
}

scene.addEventListener('click', (e) => {
  const cursor = document.getElementById('cursor');
  const raycaster = cursor.components.raycaster;
  const intersection = raycaster.getIntersection(e.target);

  if (!intersection) return;
  const clickedElement = intersection.object.el;

  if (e.shiftKey) {
    if (clickedElement && clickedElement.tagName.toLowerCase() !== 'a-scene') {
      let targetEntity = clickedElement;
      while(targetEntity.parentNode && targetEntity.parentNode !== propsContainer && targetEntity.parentNode !== scene) {
        if(targetEntity.parentNode.tagName.toLowerCase() === 'a-entity') {
          targetEntity = targetEntity.parentNode;
        } else {
          break;
        }
      }
      targetEntity.parentNode.removeChild(targetEntity);
    }
    return;
  }

  if (!activeColor) return;

  const point = intersection.point;
  const normal = intersection.face ? intersection.face.normal : { x: 0, y: 1, z: 0 };

  const posX = Math.floor(point.x + normal.x * 0.5) + 0.5;
  const posY = Math.floor(point.y + normal.y * 0.5) + 0.5;
  const posZ = Math.floor(point.z + normal.z * 0.5) + 0.5;

  const newBlock = document.createElement('a-box');
  newBlock.setAttribute('position', `${posX} ${posY} ${posZ}`);
  newBlock.setAttribute('color', activeColor);
  newBlock.setAttribute('class', 'clickable');
  
  if (activeColor === '#0288d1') {
    newBlock.setAttribute('material', 'opacity: 0.6; transparent: true');
  }

  newBlock.setAttribute('scale', '0 0 0');
  newBlock.setAttribute('animation', 'property: scale; to: 1 1 1; dur: 120; easing: easeOutQuad');

  scene.appendChild(newBlock);
});

// --- Video Recording ---
let mediaRecorder;
let recordedChunks = [];

function toggleRecording() {
  const btn = document.getElementById('record-btn');
  const canvas = scene.canvas;

  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    recordedChunks = [];
    const stream = canvas.captureStream(30);
    
    try {
      mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });
    } catch (e) {
      mediaRecorder = new MediaRecorder(stream);
    }

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'vr-classroom-recording.webm';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    };

    mediaRecorder.start();
    btn.textContent = "⏹️ Stop & Save Video";
    btn.classList.add('recording');
  } else {
    mediaRecorder.stop();
    btn.textContent = "🔴 Start Recording";
    btn.classList.remove('recording');
  }
}