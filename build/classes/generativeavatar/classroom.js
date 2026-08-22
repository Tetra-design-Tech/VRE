function setupClassroom(scene) {
  // Floor
  const floorGeometry = new THREE.PlaneGeometry(20, 20);
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x0078d7 });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Walls
  const wallGeometry = new THREE.BoxGeometry(20, 10, 0.5);
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x2c5364 });

  const backWall = new THREE.Mesh(wallGeometry, wallMaterial);
  backWall.position.set(0, 5, -10);
  scene.add(backWall);

  const frontWall = new THREE.Mesh(wallGeometry, wallMaterial);
  frontWall.position.set(0, 5, 10);
  scene.add(frontWall);

  const leftWall = new THREE.Mesh(wallGeometry, wallMaterial);
  leftWall.position.set(-10, 5, 0);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(wallGeometry, wallMaterial);
  rightWall.position.set(10, 5, 0);
  rightWall.rotation.y = Math.PI / 2;
  scene.add(rightWall);

  // Door
  const doorGeometry = new THREE.BoxGeometry(3, 7, 0.3);
  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x654321 });
  const door = new THREE.Mesh(doorGeometry, doorMaterial);
  door.position.set(-7, 3.5, 10);
  scene.add(door);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'o') door.rotation.y += 0.1; // open
    if (event.key === 'c') door.rotation.y -= 0.1; // close
  });

  // Teacher’s desk
  const deskGeometry = new THREE.BoxGeometry(3, 1, 2);
  const deskMaterial = new THREE.MeshStandardMaterial({ color: 0x5a3d2b });
  const desk = new THREE.Mesh(deskGeometry, deskMaterial);
  desk.position.set(0, 0.5, -5);
  scene.add(desk);

  // Laptop
  const laptopGeometry = new THREE.BoxGeometry(1, 0.1, 0.7);
  const laptopMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
  const laptop = new THREE.Mesh(laptopGeometry, laptopMaterial);
  laptop.position.set(0, 1, -5);
  scene.add(laptop);

  // Book
  const bookGeometry = new THREE.BoxGeometry(0.7, 0.1, 1);
  const bookMaterial = new THREE.MeshStandardMaterial({ color: 0x006400 });
  const book = new THREE.Mesh(bookGeometry, bookMaterial);
  book.position.set(1, 1, -5);
  book.name = "Book";
  scene.add(book);

  // Pencil
  const pencilGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1);
  const pencilMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00 });
  const pencil = new THREE.Mesh(pencilGeometry, pencilMaterial);
  pencil.position.set(1.5, 1, -5);
  pencil.name = "Pencil";
  scene.add(pencil);
}
