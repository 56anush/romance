// ============================================================================
// EternalOrbit - 3D Interactive romantic Journey Client Engine
// ============================================================================

// Configuration
const ANNIVERSARY_DATE = new Date("2024-12-04T00:00:00");
const CORRECT_PASSCODE = "1204";

// State
let passcode = "";
let unlocked = false;
let heartsRenderer, heartsScene, heartsCamera;
let heartsGroup, starsField;
let lettersInterval;
let activeSlideIndex = 0;

// ============================================================================
// PART 1: Passcode Lock Screen Handler
// ============================================================================
function pressKey(num) {
  if (unlocked || passcode.length >= 4) return;
  
  passcode += num;
  updatePasscodeDots();

  if (passcode.length === 4) {
    // Validate
    setTimeout(verifyPasscode, 300);
  }
}

function clearCode() {
  if (unlocked) return;
  passcode = "";
  updatePasscodeDots();
}

function backspaceCode() {
  if (unlocked || passcode.length === 0) return;
  passcode = passcode.slice(0, -1);
  updatePasscodeDots();
}

function updatePasscodeDots() {
  const dots = document.querySelectorAll('#passcodeDots .passcode-dot');
  dots.forEach((dot, idx) => {
    if (idx < passcode.length) {
      dot.classList.add('filled');
    } else {
      dot.classList.remove('filled');
    }
  });
}

function verifyPasscode() {
  if (passcode === CORRECT_PASSCODE) {
    unlockApp();
  } else {
    // Error feedback
    const dots = document.querySelectorAll('#passcodeDots .passcode-dot');
    dots.forEach(dot => {
      dot.classList.remove('filled');
      dot.classList.add('error');
    });

    // Vibrate device if API available
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }

    setTimeout(() => {
      dots.forEach(dot => dot.classList.remove('error'));
      passcode = "";
    }, 600);
  }
}

function unlockApp() {
  unlocked = true;
  
  // Transition lock screen out
  const lockScreen = document.getElementById('lockScreen');
  lockScreen.classList.add('unlocked');
  
  // Transition main app in
  const mainApp = document.getElementById('mainApp');
  mainApp.classList.add('visible');
  
  // Unmute and play music since user interacted
  const audio = document.getElementById('loveThemeSong');
  if (audio) {
    audio.play().then(() => {
      toggleMusicUI(true);
    }).catch(err => {
      console.log("Audio play blocked: ", err);
    });
  }

  // Camera zoom-in cinematic effect in background
  if (heartsCamera) {
    gsap.to(heartsCamera.position, {
      z: 12,
      y: 0,
      duration: 2.5,
      ease: "power2.out"
    });
  }

  // Run timing counters and timeline animations
  initLoveCounter();
  initTimelineAnimations();
  initLettersCarousel();
}

// Attach keyboard support for desktop testers
window.addEventListener('keydown', (e) => {
  if (unlocked) return;
  if (e.key >= '0' && e.key <= '9') {
    pressKey(parseInt(e.key));
  } else if (e.key === 'Backspace') {
    backspaceCode();
  } else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') {
    clearCode();
  }
});

// ============================================================================
// PART 2: ThreeJS 3D background with Extruded Hearts
// ============================================================================
function init3DHeartsScene() {
  const canvas = document.getElementById('heartsCanvas');
  if (!canvas) return;

  // Scene
  heartsScene = new THREE.Scene();
  heartsScene.fog = new THREE.FogExp2('#050508', 0.04);

  // Camera
  heartsCamera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  // Starts far back for lock screen, zooms in on unlock
  heartsCamera.position.set(0, 5, 25); 

  // Renderer
  heartsRenderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true
  });
  heartsRenderer.setSize(window.innerWidth, window.innerHeight);
  heartsRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Lights
  const ambient = new THREE.AmbientLight('#ffffff', 0.4);
  heartsScene.add(ambient);

  const direction = new THREE.DirectionalLight('#ff758c', 1.2);
  direction.position.set(10, 20, 10);
  heartsScene.add(direction);

  const goldDirection = new THREE.DirectionalLight('#e5c158', 0.6);
  goldDirection.position.set(-10, -10, 5);
  heartsScene.add(goldDirection);

  // Stars Particle background
  const starsGeo = new THREE.BufferGeometry();
  const starCount = 500;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount * 3; i += 3) {
    positions[i] = (Math.random() - 0.5) * 80;
    positions[i+1] = (Math.random() - 0.5) * 60;
    positions[i+2] = (Math.random() - 0.5) * 80;
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starsMat = new THREE.PointsMaterial({
    color: '#ffffff',
    size: 0.12,
    transparent: true,
    opacity: 0.6
  });
  starsField = new THREE.Points(starsGeo, starsMat);
  heartsScene.add(starsField);

  // Hearts mesh generation
  heartsGroup = new THREE.Group();
  heartsScene.add(heartsGroup);

  // Create parametric 2D heart shape
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.3);
  // Left curve
  heartShape.bezierCurveTo(-0.6, 0.8, -1.2, 0.8, -1.2, 0.2);
  heartShape.bezierCurveTo(-1.2, -0.4, -0.6, -0.9, 0, -1.4);
  // Right curve
  heartShape.bezierCurveTo(0.6, -0.9, 1.2, -0.4, 1.2, 0.2);
  heartShape.bezierCurveTo(1.2, 0.8, 0.6, 0.8, 0, 0.3);

  // Extrude settings for 3D depth
  const extrudeSettings = {
    depth: 0.25,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08
  };

  const heartGeo = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
  // Shift center of mass to center
  heartGeo.center();

  // Materials
  const pinkMat = new THREE.MeshStandardMaterial({
    color: '#ff758c',
    emissive: '#ff758c',
    emissiveIntensity: 0.15,
    roughness: 0.25,
    metalness: 0.5
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#e5c158',
    emissive: '#e5c158',
    emissiveIntensity: 0.1,
    roughness: 0.2,
    metalness: 0.8
  });

  const heartsCount = 35;
  const hearts = [];

  for (let i = 0; i < heartsCount; i++) {
    const isGold = Math.random() > 0.8;
    const mesh = new THREE.Mesh(heartGeo, isGold ? goldMat : pinkMat);

    // Random scattering in spaces
    const x = (Math.random() - 0.5) * 35;
    const y = (Math.random() - 0.5) * 30;
    const z = (Math.random() - 0.5) * 45;
    mesh.position.set(x, y, z);

    // Random scale size
    const scale = 0.4 + Math.random() * 0.5;
    mesh.scale.set(scale, scale, scale);

    // Random initial rotations
    mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );

    // Floating speed attributes
    mesh.userData = {
      floatSpeed: 0.005 + Math.random() * 0.015,
      rotSpeedX: (Math.random() - 0.5) * 0.01,
      rotSpeedY: (Math.random() - 0.5) * 0.01,
      rotSpeedZ: (Math.random() - 0.5) * 0.01,
      yOffset: y,
      oscillationAmp: 0.5 + Math.random() * 1.5
    };

    heartsGroup.add(mesh);
    hearts.push(mesh);
  }

  // Animation Loop
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const elapsedTime = clock.getElapsedTime();

    // Star drift
    starsField.rotation.y = elapsedTime * 0.008;

    // Hearts drifting oscillation
    hearts.forEach(heart => {
      // Float up and down using sin wave
      heart.position.y = heart.userData.yOffset + Math.sin(elapsedTime * heart.userData.floatSpeed * 10) * heart.userData.oscillationAmp;
      
      // Gentle spin
      heart.rotation.x += heart.userData.rotSpeedX;
      heart.rotation.y += heart.userData.rotSpeedY;
      heart.rotation.z += heart.userData.rotSpeedZ;
    });

    // Gentle camera pointer follow parallax
    if (unlocked) {
      // Small rotation offset based on window scroll
      // Camera positioning mapped directly under ScrollTrigger for main page
    }

    heartsRenderer.render(heartsScene, heartsCamera);
  }

  animate();

  // Resize Listener
  window.addEventListener('resize', () => {
    heartsCamera.aspect = window.innerWidth / window.innerHeight;
    heartsCamera.updateProjectionMatrix();
    heartsRenderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// ============================================================================
// PART 3: Parallax Scrolling flythrough using GSAP
// ============================================================================
function initTimelineAnimations() {
  gsap.registerPlugin(ScrollTrigger);

  // 3D Canvas flythrough with Scroll
  gsap.to(heartsCamera.position, {
    scrollTrigger: {
      trigger: "#mainApp",
      start: "top top",
      end: "bottom bottom",
      scrub: 1.5,
    },
    z: -15, // flies camera directly forward through the floating hearts
    y: -4,
    x: 2,
    ease: "none"
  });

  // Parallax milestones elements slide-in
  const timelineItems = document.querySelectorAll('.timeline-item');
  timelineItems.forEach((item, idx) => {
    const dot = item.querySelector('.timeline-dot');
    const content = item.querySelectorAll('div')[1]; // text container
    const visual = item.querySelectorAll('div')[2] || item.querySelectorAll('div')[0]; // card/image container

    // Scale up dots
    gsap.fromTo(dot, 
      { scale: 0.5, opacity: 0.3 },
      { 
        scale: 1.2, 
        opacity: 1, 
        duration: 0.6,
        scrollTrigger: {
          trigger: item,
          start: "top 75%",
          toggleActions: "play none none reverse"
        }
      }
    );

    // Slide in cards and text
    const isEven = idx % 2 === 0;
    
    gsap.fromTo(content,
      { x: isEven ? -60 : 60, opacity: 0 },
      {
        x: 0,
        opacity: 1,
        duration: 1.0,
        ease: "power3.out",
        scrollTrigger: {
          trigger: item,
          start: "top 70%",
          toggleActions: "play none none reverse"
        }
      }
    );

    gsap.fromTo(visual,
      { x: isEven ? 60 : -60, opacity: 0 },
      {
        x: 0,
        opacity: 1,
        duration: 1.0,
        ease: "power3.out",
        scrollTrigger: {
          trigger: item,
          start: "top 70%",
          toggleActions: "play none none reverse"
        }
      }
    );
  });
}

// ============================================================================
// PART 4: Real-Time Anniversary Love Counter
// ============================================================================
function initLoveCounter() {
  function updateCounter() {
    const now = new Date();
    const diff = now.getTime() - ANNIVERSARY_DATE.getTime();

    // Math conversions
    const msInDay = 1000 * 60 * 60 * 24;
    const msInHour = 1000 * 60 * 60;
    const msInMin = 1000 * 60;

    const days = Math.floor(diff / msInDay);
    const hours = Math.floor((diff % msInDay) / msInHour);
    const mins = Math.floor((diff % msInHour) / msInMin);
    const secs = Math.floor((diff % msInMin) / 1000);

    // Draw to DOM
    document.getElementById('daysVal').textContent = String(days).padStart(2, '0');
    document.getElementById('hoursVal').textContent = String(hours).padStart(2, '0');
    document.getElementById('minsVal').textContent = String(mins).padStart(2, '0');
    document.getElementById('secsVal').textContent = String(secs).padStart(2, '0');
  }

  // Initial call and set interval
  updateCounter();
  setInterval(updateCounter, 1000);
}

// ============================================================================
// PART 5: Floating Music Player Dock
// ============================================================================
function initMusicPlayer() {
  const audio = document.getElementById('loveThemeSong');
  const btn = document.getElementById('playAudioBtn');
  const icon = document.getElementById('playIcon');
  const waveBars = document.querySelectorAll('#audioWave .wave-bar');

  if (!audio || !btn) return;

  btn.addEventListener('click', () => {
    if (audio.paused) {
      audio.play().then(() => {
        toggleMusicUI(true);
      });
    } else {
      audio.pause();
      toggleMusicUI(false);
    }
  });

  // Handle case where browser plays or blocks it
  audio.addEventListener('play', () => toggleMusicUI(true));
  audio.addEventListener('pause', () => toggleMusicUI(false));
}

function toggleMusicUI(isPlaying) {
  const icon = document.getElementById('playIcon');
  const waveBars = document.querySelectorAll('#audioWave .wave-bar');

  if (isPlaying) {
    icon.className = 'fa-solid fa-pause';
    waveBars.forEach(bar => bar.classList.add('playing'));
  } else {
    icon.className = 'fa-solid fa-play ml-1';
    waveBars.forEach(bar => bar.classList.remove('playing'));
  }
}

// ============================================================================
// PART 6: Letters Slider Carousel
// ============================================================================
function initLettersCarousel() {
  // Start rotation
  lettersInterval = setInterval(() => {
    let next = (activeSlideIndex + 1) % 3;
    jumpToSlide(next);
  }, 8000);
}

function jumpToSlide(idx) {
  if (idx === activeSlideIndex) return;

  // Clear auto loop interval to avoid visual bugs
  clearInterval(lettersInterval);

  const slides = document.querySelectorAll('#lettersSlider .slider-slide');
  const dots = document.querySelectorAll('#lettersDots .slider-dot');

  const currentSlide = slides[activeSlideIndex];
  const targetSlide = slides[idx];

  // GSAP transition
  gsap.to(currentSlide, {
    opacity: 0,
    scale: 0.9,
    z: -100,
    duration: 0.5,
    ease: "power2.inOut",
    onComplete: () => {
      currentSlide.classList.remove('active');
    }
  });

  // Scale in target
  targetSlide.classList.add('active');
  gsap.fromTo(targetSlide,
    { opacity: 0, scale: 0.9, z: -100 },
    { opacity: 1, scale: 1, z: 0, duration: 0.6, ease: "power2.out" }
  );

  // Update dots indicator active state
  dots[activeSlideIndex].classList.remove('active');
  dots[idx].classList.add('active');

  activeSlideIndex = idx;

  // Restart carousel loop
  lettersInterval = setInterval(() => {
    let next = (activeSlideIndex + 1) % 3;
    jumpToSlide(next);
  }, 8000);
}

// ============================================================================
// Initialization Entrypoint
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  // Setup 3D background instantly (so lock screen has beautiful hearts floating!)
  init3DHeartsScene();
  
  // Setup player handles
  initMusicPlayer();
  
  // Custom global mouse pointer logic to interact with Three.js (optional details)
  window.addEventListener('mousemove', (e) => {
    if (heartsCamera && unlocked) {
      const xOffset = (e.clientX / window.innerWidth - 0.5) * 2;
      const yOffset = (e.clientY / window.innerHeight - 0.5) * 2;
      
      // Move camera target offset slightly to create look parallax
      gsap.to(heartsCamera.rotation, {
        y: -xOffset * 0.05,
        x: -yOffset * 0.05,
        duration: 1.0,
        ease: "power1.out"
      });
    }
  });
});
