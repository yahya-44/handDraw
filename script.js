const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');

let particles = []; // لنظام الشرار الكهربائي
let drawingPath = []; // للرسم الاحترافي

function resize() {
    canvasElement.width = window.innerWidth;
    canvasElement.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// دالة لإنشاء شرار كهربائي
function createLightning(p1, p2) {
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    for (let i = 0; i < 5; i++) {
        particles.push({
            x: midX, y: midY,
            vx: (Math.random() - 0.5) * 15,
            vy: (Math.random() - 0.5) * 15,
            life: 1.0,
            color: '#70d6ff'
        });
    }
}

function onResults(results) {
    canvasCtx.save();
    
    // 1. رسم فيديو الكاميرا كخلفية (مع عكسه ليكون كالمرآة)
    canvasCtx.scale(-1, 1);
    canvasCtx.translate(-canvasElement.width, 0);
    canvasCtx.globalAlpha = 0.6; // شفافية الفيديو ليعطي مظهر سينمائي
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.globalAlpha = 1.0;

    if (results.multiHandLandmarks && results.multiHandLandmarks.length >= 1) {
        const hands = results.multiHandLandmarks;
        
        // تتبع اليد الأولى للرسم
        const hand1 = hands[0];
        const index1 = { x: hand1[8].x * canvasElement.width, y: hand1[8].y * canvasElement.height };
        const thumb1 = { x: hand1[4].x * canvasElement.width, y: hand1[4].y * canvasElement.height };

        // ميزة الشرار: إذا كان هناك يدين
        if (hands.length === 2) {
            const hand2 = hands[1];
            const index2 = { x: hand2[8].x * canvasElement.width, y: hand2[8].y * canvasElement.height };
            
            const distBetweenHands = Math.hypot(index1.x - index2.x, index1.y - index2.y);
            
            // إذا قمت بمباعدة اليدين لمسافة معينة، يظهر الشرار
            if (distBetweenHands > 200 && distBetweenHands < 500) {
                createLightning(index1, index2);
                // رسم خط كهربائي متعرج بينهما
                canvasCtx.beginPath();
                canvasCtx.moveTo(index1.x, index1.y);
                canvasCtx.lineTo(index2.x, index2.y);
                canvasCtx.strokeStyle = "#fff";
                canvasCtx.lineWidth = 2;
                canvasCtx.shadowBlur = 20;
                canvasCtx.shadowColor = "#0ff";
                canvasCtx.stroke();
            }
        }

        // منطق الرسم بـ "قرصة" السبابة والإبهام
        const pinch = Math.hypot(index1.x - thumb1.x, index1.y - thumb1.y);
        if (pinch < 40) {
            drawingPath.push({ x: index1.x, y: index1.y, color: '#0ff' });
        }
    }

    // رسم الشرار (Particles)
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
        canvasCtx.beginPath();
        canvasCtx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        canvasCtx.fillStyle = `rgba(112, 214, 255, ${p.life})`;
        canvasCtx.fill();
        p.x += p.vx; p.y += p.vy; p.life -= 0.02;
    });

    // رسم خطوط الرسم بنمط نيون متوهج
    if (drawingPath.length > 1) {
        canvasCtx.beginPath();
        canvasCtx.lineWidth = 5;
        canvasCtx.lineJoin = "round";
        canvasCtx.lineCap = "round";
        canvasCtx.strokeStyle = "#0ff";
        canvasCtx.shadowBlur = 15;
        canvasCtx.shadowColor = "#0ff";
        for (let i = 1; i < drawingPath.length; i++) {
            canvasCtx.lineTo(drawingPath[i].x, drawingPath[i].y);
        }
        canvasCtx.stroke();
    }

    canvasCtx.restore();
}

// إعداد MediaPipe Hands
const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
});
hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    width: 1280, height: 720
});
camera.start();