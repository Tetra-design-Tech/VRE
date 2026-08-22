import java.awt.*;
import java.awt.event.*;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import javax.swing.*;

public class VRHumanoidSimulation3D extends JPanel {

    // --- 3D GEOMETRY CLASSES ---
    static class Point3D {
        double x, y, z;
        Point3D(double x, double y, double z) {
            this.x = x;
            this.y = y;
            this.z = z;
        }
    }

    static class Triangle3D implements Comparable<Triangle3D> {
        Point3D v1, v2, v3;
        Color baseColor;
        double avgZ;

        Triangle3D(Point3D v1, Point3D v2, Point3D v3, Color color) {
            this.v1 = v1;
            this.v2 = v2;
            this.v3 = v3;
            this.baseColor = color;
        }

        @Override
        public int compareTo(Triangle3D o) {
            return Double.compare(o.avgZ, this.avgZ);
        }
    }

    // Terrain Mesh Data
    private final List<Triangle3D> terrainMesh = new ArrayList<>();
    
    // Avatar Position & Heading
    private double avatarX = 0.0;
    private double avatarZ = 0.0;
    private double avatarY = 0.0; // Vertical position for jumping
    private double avatarHeading = 0.0; // Radians direction

    // Camera Orbiting & Follow Parameters (Fixed Camera System)
    private double camYaw = 0.0;
    private double camPitch = 0.25;
    private double camDistance = 4.5;

    // Jump Physics & Animation
    private double jumpVelocity = 0.0;
    private boolean isJumping = false;
    private static final double GRAVITY = 0.015;
    private static final double JUMP_STRENGTH = 0.28;

    // Animation Parameters
    private double animTime = 0.0;
    private boolean isMoving = false;
    private double walkBobY = 0.0;
    private double limbSwingAngle = 0.0;

    // Input States
    private final Set<Integer> activeKeys = new HashSet<>();

    public VRHumanoidSimulation3D() {
        setFocusable(true);
        requestFocusInWindow();

        buildGrasslandField();

        // --- KEY LISTENERS ---
        addKeyListener(new KeyAdapter() {
            @Override
            public void keyPressed(KeyEvent e) {
                if (!activeKeys.contains(e.getKeyCode())) {
                    activeKeys.add(e.getKeyCode());

                    // Jump Trigger (Jump sound completely removed)
                    if (e.getKeyCode() == KeyEvent.VK_SPACE && !isJumping) {
                        isJumping = true;
                        jumpVelocity = JUMP_STRENGTH;
                    }
                }
            }

            @Override
            public void keyReleased(KeyEvent e) {
                activeKeys.remove(e.getKeyCode());
            }
        });

        // Game/Animation Loop Timer (~60 FPS)
        Timer timer = new Timer(16, e -> {
            updateAvatarMovement();
            updateCameraPosition();
            repaint();
        });
        timer.start();
    }

    // Smoothly update camera direction relative to avatar movement heading
    private void updateCameraPosition() {
        double diffYaw = avatarHeading - camYaw;
        while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
        while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
        camYaw += diffYaw * 0.08; // Smooth camera rotation tracking behind avatar
    }

    // --- MOVEMENT, PHYSICS & ANIMATION UPDATES ---
    private void updateAvatarMovement() {
        double moveSpeed = 0.18;
        isMoving = false;

        double moveDx = 0.0;
        double moveDz = 0.0;

        // Direct Directional Movement Mapping (W/S/A/D or Arrow keys)
        if (activeKeys.contains(KeyEvent.VK_W) || activeKeys.contains(KeyEvent.VK_UP)) {
            moveDz += moveSpeed;
        }
        if (activeKeys.contains(KeyEvent.VK_S) || activeKeys.contains(KeyEvent.VK_DOWN)) {
            moveDz -= moveSpeed;
        }
        if (activeKeys.contains(KeyEvent.VK_A) || activeKeys.contains(KeyEvent.VK_LEFT)) {
            moveDx -= moveSpeed;
        }
        if (activeKeys.contains(KeyEvent.VK_D) || activeKeys.contains(KeyEvent.VK_RIGHT)) {
            moveDx += moveSpeed;
        }

        // Apply Position Updates & Update Heading directly to direction of travel
        if (moveDx != 0 || moveDz != 0) {
            avatarX += moveDx;
            avatarZ += moveDz;
            avatarHeading = Math.atan2(moveDx, moveDz);
            isMoving = true;
        }

        // Jump Physics (Sound effects removed entirely)
        if (isJumping) {
            avatarY += jumpVelocity;
            jumpVelocity -= GRAVITY;

            // Landing check
            if (avatarY <= 0.0) {
                avatarY = 0.0;
                isJumping = false;
                jumpVelocity = 0.0;
            }
        }

        // Running Procedural Limb Animations
        if (isMoving && !isJumping) {
            animTime += 0.35;
            walkBobY = Math.abs(Math.sin(animTime)) * 0.08;
            limbSwingAngle = Math.sin(animTime) * 0.65;
        } else if (isJumping) {
            limbSwingAngle = 0.8; 
            walkBobY = 0;
        } else {
            walkBobY *= 0.8;
            limbSwingAngle *= 0.8;
        }
    }

    // --- TERRAIN GENERATION ---
    private void buildGrasslandField() {
        int gridSize = 40;
        double tileSize = 1.0;
        double startX = -(gridSize * tileSize) / 2.0;
        double startZ = -(gridSize * tileSize) / 2.0;
        double floorY = 1.6;

        Color grassGreen1 = new Color(76, 153, 0);
        Color grassGreen2 = new Color(85, 170, 0);

        for (int i = 0; i < gridSize; i++) {
            for (int j = 0; j < gridSize; j++) {
                double x = startX + i * tileSize;
                double z = startZ + j * tileSize;
                Color color = ((i + j) % 2 == 0) ? grassGreen1 : grassGreen2;

                Point3D p1 = new Point3D(x, floorY, z);
                Point3D p2 = new Point3D(x + tileSize, floorY, z);
                Point3D p3 = new Point3D(x + tileSize, floorY, z + tileSize);
                Point3D p4 = new Point3D(x, floorY, z + tileSize);

                terrainMesh.add(new Triangle3D(p1, p2, p3, color));
                terrainMesh.add(new Triangle3D(p1, p3, p4, color));
            }
        }
    }

    // --- HUMANOID (DETAILED FLASH) 3D MESH GENERATION ---
    private List<Triangle3D> generateAnimatedHumanoidMesh() {
        List<Triangle3D> avatarMesh = new ArrayList<>();
        
        Color crimsonRed = new Color(180, 20, 25);
        Color darkRed = new Color(120, 10, 15);
        Color flashGold = new Color(240, 190, 30);
        Color skinColor = new Color(225, 175, 145);
        Color eyeWhite = new Color(255, 255, 255);

        double yOffset = -walkBobY - avatarY;

        double leftArmZ = Math.sin(-limbSwingAngle) * 0.35;
        double rightArmZ = Math.sin(limbSwingAngle) * 0.35;
        double leftLegZ = Math.sin(limbSwingAngle) * 0.45;
        double rightLegZ = Math.sin(-limbSwingAngle) * 0.45;

        // --- HEAD & HUMANOID FACE FEATURES ---
        // Cowl / Head
        add3DSphere(avatarMesh, new Point3D(0, -1.40 + yOffset, 0), 0.18, 12, crimsonRed);
        // Lower Face cutout (Skin)
        add3DSphere(avatarMesh, new Point3D(0, -1.35 + yOffset, 0.10), 0.08, 8, skinColor);
        // Humanoid Nose Definition
        add3DCylinder(avatarMesh, new Point3D(0, -1.37 + yOffset, 0.18), 0.015, 0.025, 0.05, 4, skinColor);
        // Eyes (Left and Right)
        add3DSphere(avatarMesh, new Point3D(-0.06, -1.41 + yOffset, 0.15), 0.025, 6, eyeWhite);
        add3DSphere(avatarMesh, new Point3D(0.06, -1.41 + yOffset, 0.15), 0.025, 6, eyeWhite);

        // Neck
        add3DCylinder(avatarMesh, new Point3D(0, -1.22 + yOffset, 0), 0.08, 0.10, 0.10, 8, crimsonRed);

        // Lightning Wing Accents on Head
        add3DCylinder(avatarMesh, new Point3D(-0.19, -1.42 + yOffset, 0), 0.02, 0.005, 0.12, 4, flashGold);
        add3DCylinder(avatarMesh, new Point3D(0.19, -1.42 + yOffset, 0), 0.02, 0.005, 0.12, 4, flashGold);

        // --- TORSO, SHOULDERS & CHEST EMBLEM ---
        // Pectorals / Chest shape
        add3DCylinder(avatarMesh, new Point3D(-0.10, -1.05 + yOffset, 0.02), 0.13, 0.11, 0.20, 10, crimsonRed);
        add3DCylinder(avatarMesh, new Point3D(0.10, -1.05 + yOffset, 0.02), 0.13, 0.11, 0.20, 10, crimsonRed);
        
        // Chest Lightning Bolt Emblem
        add3DCylinder(avatarMesh, new Point3D(0, -1.02 + yOffset, 0.13), 0.07, 0.07, 0.02, 10, Color.WHITE);
        add3DCylinder(avatarMesh, new Point3D(0, -1.02 + yOffset, 0.14), 0.04, 0.01, 0.06, 4, flashGold);

        // Waist & Utility Belt
        add3DCylinder(avatarMesh, new Point3D(0, -0.85 + yOffset, 0), 0.21, 0.19, 0.22, 12, crimsonRed);
        add3DCylinder(avatarMesh, new Point3D(0, -0.63 + yOffset, 0), 0.19, 0.17, 0.18, 10, darkRed);
        add3DCylinder(avatarMesh, new Point3D(0, -0.45 + yOffset, 0), 0.18, 0.19, 0.08, 10, flashGold);

        // --- HUMANOID ARMS & HANDS ---
        // Left Arm (Shoulder, Bicep, Elbow Joint, Forearm, Hand)
        add3DSphere(avatarMesh, new Point3D(-0.28, -1.02 + yOffset, 0), 0.10, 8, crimsonRed);
        add3DCylinder(avatarMesh, new Point3D(-0.30, -0.92 + yOffset, leftArmZ * 0.5), 0.075, 0.065, 0.35, 8, crimsonRed);
        add3DSphere(avatarMesh, new Point3D(-0.30, -0.55 + yOffset, leftArmZ * 0.8), 0.065, 8, flashGold);
        add3DCylinder(avatarMesh, new Point3D(-0.30, -0.48 + yOffset, leftArmZ), 0.065, 0.05, 0.35, 8, crimsonRed);
        add3DSphere(avatarMesh, new Point3D(-0.30, -0.10 + yOffset, leftArmZ * 1.1), 0.055, 8, skinColor); // Humanoid Hand

        // Right Arm (Shoulder, Bicep, Elbow Joint, Forearm, Hand)
        add3DSphere(avatarMesh, new Point3D(0.28, -1.02 + yOffset, 0), 0.10, 8, crimsonRed);
        add3DCylinder(avatarMesh, new Point3D(0.30, -0.92 + yOffset, rightArmZ * 0.5), 0.075, 0.065, 0.35, 8, crimsonRed);
        add3DSphere(avatarMesh, new Point3D(0.30, -0.55 + yOffset, rightArmZ * 0.8), 0.065, 8, flashGold);
        add3DCylinder(avatarMesh, new Point3D(0.30, -0.48 + yOffset, rightArmZ), 0.065, 0.05, 0.35, 8, crimsonRed);
        add3DSphere(avatarMesh, new Point3D(0.30, -0.10 + yOffset, rightArmZ * 1.1), 0.055, 8, skinColor); // Humanoid Hand

        // --- HUMANOID LEGS & BOOTS ---
        // Left Leg (Thigh, Knee Joint, Shin, Gold Flash Boot)
        add3DCylinder(avatarMesh, new Point3D(-0.12, -0.25 + yOffset, leftLegZ * 0.5), 0.11, 0.085, 0.58, 8, crimsonRed);
        add3DSphere(avatarMesh, new Point3D(-0.12, 0.33 + yOffset, leftLegZ * 0.8), 0.075, 8, darkRed);
        add3DCylinder(avatarMesh, new Point3D(-0.12, 0.41 + yOffset, leftLegZ), 0.075, 0.055, 0.60, 8, flashGold);
        add3DCylinder(avatarMesh, new Point3D(-0.12, 1.01 + yOffset, -0.06 + leftLegZ), 0.06, 0.07, 0.16, 8, flashGold); // Boot Foot

        // Right Leg (Thigh, Knee Joint, Shin, Gold Flash Boot)
        add3DCylinder(avatarMesh, new Point3D(0.12, -0.25 + yOffset, rightLegZ * 0.5), 0.11, 0.085, 0.58, 8, crimsonRed);
        add3DSphere(avatarMesh, new Point3D(0.12, 0.33 + yOffset, rightLegZ * 0.8), 0.075, 8, darkRed);
        add3DCylinder(avatarMesh, new Point3D(0.12, 0.41 + yOffset, rightLegZ), 0.075, 0.055, 0.60, 8, flashGold);
        add3DCylinder(avatarMesh, new Point3D(0.12, 1.01 + yOffset, -0.06 + rightLegZ), 0.06, 0.07, 0.16, 8, flashGold); // Boot Foot

        return avatarMesh;
    }

    private void add3DSphere(List<Triangle3D> meshList, Point3D center, double radius, int segments, Color color) {
        for (int i = 0; i < segments; i++) {
            double lat0 = Math.PI * (-0.5 + (double) i / segments);
            double z0 = Math.sin(lat0) * radius;
            double r0 = Math.cos(lat0) * radius;

            double lat1 = Math.PI * (-0.5 + (double) (i + 1) / segments);
            double z1 = Math.sin(lat1) * radius;
            double r1 = Math.cos(lat1) * radius;

            for (int j = 0; j < segments; j++) {
                double lng0 = 2 * Math.PI * (double) j / segments;
                double x0 = Math.cos(lng0);
                double y0 = Math.sin(lng0);

                double lng1 = 2 * Math.PI * (double) (j + 1) / segments;
                double x1 = Math.cos(lng1);
                double y1 = Math.sin(lng1);

                Point3D v1 = new Point3D(center.x + x0 * r0, center.y + z0, center.z + y0 * r0);
                Point3D v2 = new Point3D(center.x + x1 * r0, center.y + z0, center.z + y0 * r0);
                Point3D v3 = new Point3D(center.x + x1 * r1, center.y + z1, center.z + y1 * r1);
                Point3D v4 = new Point3D(center.x + x0 * r1, center.y + z1, center.z + y1 * r1);

                meshList.add(new Triangle3D(v1, v2, v3, color));
                meshList.add(new Triangle3D(v1, v3, v4, color));
            }
        }
    }

    private void add3DCylinder(List<Triangle3D> meshList, Point3D topCenter, double rTop, double rBottom, double height, int sides, Color color) {
        for (int i = 0; i < sides; i++) {
            double a1 = 2 * Math.PI * i / sides;
            double a2 = 2 * Math.PI * (i + 1) / sides;

            Point3D t1 = new Point3D(topCenter.x + rTop * Math.cos(a1), topCenter.y, topCenter.z + rTop * Math.sin(a1));
            Point3D t2 = new Point3D(topCenter.x + rTop * Math.cos(a2), topCenter.y, topCenter.z + rTop * Math.sin(a2));

            Point3D b1 = new Point3D(topCenter.x + rBottom * Math.cos(a1), topCenter.y + height, topCenter.z + rBottom * Math.sin(a1));
            Point3D b2 = new Point3D(topCenter.x + rBottom * Math.cos(a2), topCenter.y + height, topCenter.z + rBottom * Math.sin(a2));

            meshList.add(new Triangle3D(t1, t2, b2, color));
            meshList.add(new Triangle3D(t1, b2, b1, color));
        }
    }

    // --- RENDERING PIPELINE ---
    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        Graphics2D g2 = (Graphics2D) g;
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        int width = getWidth();
        int height = getHeight();

        // Sky Background
        GradientPaint skyGradient = new GradientPaint(0, 0, new Color(102, 178, 255), 0, height, new Color(204, 229, 255));
        g2.setPaint(skyGradient);
        g2.fillRect(0, 0, width, height);

        // Sun
        g2.setColor(new Color(255, 240, 150));
        g2.fillOval(width - 140, 40, 80, 80);

        List<Triangle3D> renderList = new ArrayList<>();

        // Process Terrain Mesh
        for (Triangle3D tri : terrainMesh) {
            Point3D t1 = transformPoint(tri.v1, false);
            Point3D t2 = transformPoint(tri.v2, false);
            Point3D t3 = transformPoint(tri.v3, false);

            Triangle3D transformed = new Triangle3D(t1, t2, t3, tri.baseColor);
            transformed.avgZ = (t1.z + t2.z + t3.z) / 3.0;
            renderList.add(transformed);
        }

        // Process Avatar Mesh
        List<Triangle3D> avatarMesh = generateAnimatedHumanoidMesh();
        for (Triangle3D tri : avatarMesh) {
            Point3D t1 = transformPoint(tri.v1, true);
            Point3D t2 = transformPoint(tri.v2, true);
            Point3D t3 = transformPoint(tri.v3, true);

            Triangle3D transformed = new Triangle3D(t1, t2, t3, tri.baseColor);
            transformed.avgZ = (t1.z + t2.z + t3.z) / 3.0;
            renderList.add(transformed);
        }

        // Painter's Algorithm Depth Sorting
        Collections.sort(renderList);

        // Lighting Direction
        double lx = 0.5, ly = -0.8, lz = 0.7;
        double lLen = Math.sqrt(lx * lx + ly * ly + lz * lz);
        lx /= lLen; ly /= lLen; lz /= lLen;

        for (Triangle3D tri : renderList) {
            double ax = tri.v2.x - tri.v1.x, ay = tri.v2.y - tri.v1.y, az = tri.v2.z - tri.v1.z;
            double bx = tri.v3.x - tri.v1.x, by = tri.v3.y - tri.v1.y, bz = tri.v3.z - tri.v1.z;

            double nx = ay * bz - az * by;
            double ny = az * bx - ax * bz;
            double nz = ax * by - ay * bx;
            double nLen = Math.sqrt(nx * nx + ny * ny + nz * nz);

            if (nLen > 0) {
                nx /= nLen; ny /= nLen; nz /= nLen;
            }

            double dot = Math.max(0.35, nx * lx + ny * ly + nz * lz);

            Color litColor = new Color(
                    (int) Math.min(255, tri.baseColor.getRed() * dot),
                    (int) Math.min(255, tri.baseColor.getGreen() * dot),
                    (int) Math.min(255, tri.baseColor.getBlue() * dot)
            );

            Point p1 = project(tri.v1, width, height);
            Point p2 = project(tri.v2, width, height);
            Point p3 = project(tri.v3, width, height);

            Polygon poly = new Polygon();
            poly.addPoint(p1.x, p1.y);
            poly.addPoint(p2.x, p2.y);
            poly.addPoint(p3.x, p3.y);

            g2.setColor(litColor);
            g2.fill(poly);

            // Subtle Mesh Line Details
            g2.setColor(new Color(20, 20, 20, 40));
            g2.draw(poly);
        }

        drawOverlayHUD(g2);
    }

    // --- FIXED CAMERA & WORLD TRANSFORM PIPELINE ---
    private Point3D transformPoint(Point3D p, boolean isAvatarGeometry) {
        double worldX = p.x;
        double worldY = p.y;
        double worldZ = p.z;

        if (isAvatarGeometry) { 
            // Local avatar rotation based on heading direction
            double rx = p.x * Math.cos(avatarHeading) - p.z * Math.sin(avatarHeading);
            double rz = p.x * Math.sin(avatarHeading) + p.z * Math.cos(avatarHeading);

            worldX = rx + avatarX;
            worldZ = rz + avatarZ;
        }

        // Camera position following smoothly behind character
        double targetCamX = avatarX - Math.sin(camYaw) * camDistance;
        double targetCamZ = avatarZ - Math.cos(camYaw) * camDistance;

        double relX = worldX - targetCamX;
        double relY = worldY - (-0.3);
        double relZ = worldZ - targetCamZ;

        // Rotate world relative to Camera Yaw angle
        double rotX = relX * Math.cos(-camYaw) - relZ * Math.sin(-camYaw);
        double rotZ = relX * Math.sin(-camYaw) + relZ * Math.cos(-camYaw);

        // Apply Pitch angle tilt looking towards character
        double finalY = relY * Math.cos(camPitch) - rotZ * Math.sin(camPitch);
        double finalZ = relY * Math.sin(camPitch) + rotZ * Math.cos(camPitch);

        return new Point3D(rotX, finalY, finalZ);
    }

    private Point project(Point3D p, int width, int height) {
        double zoom = 280.0;
        double cameraDistance = 2.0;
        double scale = zoom / (p.z + cameraDistance);
        int x = (int) (p.x * scale + width / 2.0);
        int y = (int) (p.y * scale + height / 2.0);
        return new Point(x, y);
    }

    private void drawOverlayHUD(Graphics2D g2) {
        g2.setColor(new Color(20, 20, 25, 180));
        g2.fillRect(15, 15, 270, 100);
        g2.setColor(Color.WHITE);
        g2.setFont(new Font("SansSerif", Font.BOLD, 12));
        g2.drawString("3D AVATAR SIMULATION CONTROLS:", 25, 33);
        g2.setFont(new Font("SansSerif", Font.PLAIN, 11));
        g2.drawString("• W / S or UP/DOWN  : Move Forward/Back", 25, 52);
        g2.drawString("• A / D or LEFT/RIGHT: Move Left/Right", 25, 69);
        g2.drawString("• SPACE             : Jump (Silent)", 25, 86);
    }

    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            JFrame frame = new JFrame("Humanoid 3D Avatar Simulation");
            VRHumanoidSimulation3D panel = new VRHumanoidSimulation3D();
            frame.add(panel);
            frame.setSize(950, 720);
            frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
            frame.setLocationRelativeTo(null);
            frame.setVisible(true);
        });
    }
}