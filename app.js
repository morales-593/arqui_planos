/**
 * ArquiPlanos - Application Logic (Simplified - Single Photo)
 * Supports multiple objects, LocalStorage database, CRUD actions,
 * and multi-page PDF generation with single photo per object.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- STATE MANAGEMENT ---
  let savedObjects = [];       // Array of saved objects in database
  let currentPhoto = null;     // Current photo data: { src, rotation }
  let editingObjectId = null;  // ID of the object currently being edited (null if new)
  let cameraStream = null;     // Active camera stream reference

  // --- PAGINATION STATE ---
  const ITEMS_PER_PAGE = 5;
  let currentPage = 1;

  // --- DOM ELEMENTS ---
  const photoInput = document.getElementById('photo-input');
  const btnSelectPhoto = document.getElementById('btn-select-photo');
  const btnOpenCamera = document.getElementById('btn-open-camera');
  const uploadZone = document.getElementById('upload-zone');
  const photoPreviewContainer = document.getElementById('photo-preview-container');
  const photoPreviewImg = document.getElementById('photo-preview-img');
  const btnViewPhoto = document.getElementById('btn-view-photo');
  const btnRotatePhoto = document.getElementById('btn-rotate-photo');
  const btnReplacePhoto = document.getElementById('btn-replace-photo');
  const btnDeletePhoto = document.getElementById('btn-delete-photo');

  // Camera Elements
  const cameraZone = document.getElementById('camera-zone');
  const cameraVideo = document.getElementById('camera-video');
  const cameraCanvas = document.getElementById('camera-canvas');
  const btnCapturePhoto = document.getElementById('btn-capture-photo');
  const btnCloseCamera = document.getElementById('btn-close-camera');

  // Form Elements
  const form = document.getElementById('measurement-form');
  const formModeTitle = document.getElementById('form-mode-title');
  const formModeSubtitle = document.getElementById('form-mode-subtitle');
  const editIndicatorBadge = document.getElementById('edit-indicator-badge');
  
  const objectTitleInput = document.getElementById('object-title');
  const nativeSelect = document.getElementById('measurement-unit');
  const customSelectTrigger = document.getElementById('custom-select-trigger');
  const customSelectContainer = document.getElementById('custom-select-container');
  const customOptions = document.querySelectorAll('.custom-option');

  const inputLargo = document.getElementById('input-largo');
  const inputAncho = document.getElementById('input-ancho');
  const inputAlto = document.getElementById('input-alto');
  const labelLargo = document.getElementById('label-largo');
  const labelAncho = document.getElementById('label-ancho');
  const labelAlto = document.getElementById('label-alto');
  const groupLargo = document.getElementById('group-largo');
  const groupAncho = document.getElementById('group-ancho');
  const groupAlto = document.getElementById('group-alto');
  const groupCalculated = document.getElementById('group-calculated');
  const calculatedValue = document.getElementById('calculated-value');

  const btnSaveObject = document.getElementById('btn-save-object');
  const btnNewObject = document.getElementById('btn-new-object');

  // Saved objects table
  const objectsTableBody = document.getElementById('objects-table-body');
  const savedCounter = document.getElementById('saved-counter');
  const btnExportAll = document.getElementById('btn-export-all-pdf');

  // Pagination
  const btnPrevPage = document.getElementById('btn-prev-page');
  const btnNextPage = document.getElementById('btn-next-page');
  const paginationText = document.getElementById('pagination-text');

  // Lightbox Modal
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  // Toast Container
  const toastContainer = document.getElementById('toast-container');

  // --- INITIALIZATION ---
  initApp();

  function initApp() {
    const stored = localStorage.getItem('arquiplanos_objects');
    if (stored) {
      try {
        savedObjects = JSON.parse(stored);
      } catch (e) {
        console.error('Error loading saved objects', e);
        savedObjects = [];
      }
    }
    
    setupEvents();
    updateFormLayout();
    renderObjectsTable();
  }

  // --- TOAST NOTIFICATIONS ---
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-triangle-exclamation';
    
    toast.innerHTML = `
      <i class="fa-solid ${iconClass}"></i>
      <span class="toast-message">${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = 'slide-in 0.25s reverse forwards';
      toast.addEventListener('animationend', () => {
        toast.remove();
      });
    }, 3500);
  }

  // --- EVENTS SETUP ---
  function setupEvents() {
    btnSelectPhoto.addEventListener('click', () => photoInput.click());

    photoInput.addEventListener('change', handlePhotoFile);

    // Camera
    btnOpenCamera.addEventListener('click', openCamera);
    btnCapturePhoto.addEventListener('click', captureFromCamera);
    btnCloseCamera.addEventListener('click', closeCamera);
    
    // Drag & Drop
    uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.classList.add('drag-hover');
    });
    uploadZone.addEventListener('dragleave', () => {
      uploadZone.classList.remove('drag-hover');
    });
    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.classList.remove('drag-hover');
      if (e.dataTransfer.files.length > 0) {
        handleDroppedFile(e.dataTransfer.files[0]);
      }
    });

    // Photo preview actions
    btnViewPhoto.addEventListener('click', () => {
      if (currentPhoto) {
        loadImgElement(currentPhoto.src).then(img => {
          const rotatedData = getRotatedImageBase64(img, currentPhoto.rotation);
          lightboxImg.src = rotatedData;
          lightboxModal.classList.add('active');
        });
      }
    });

    btnRotatePhoto.addEventListener('click', () => {
      if (currentPhoto) {
        currentPhoto.rotation = (currentPhoto.rotation + 90) % 360;
        updatePhotoPreview();
        showToast('Foto rotada 90°', 'info');
      }
    });

    btnReplacePhoto.addEventListener('click', () => {
      photoInput.click();
    });

    btnDeletePhoto.addEventListener('click', () => {
      currentPhoto = null;
      updatePhotoPreview();
      showToast('Foto eliminada', 'info');
    });

    // Custom select
    customSelectTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      customSelectContainer.classList.toggle('active');
    });
    document.addEventListener('click', () => {
      customSelectContainer.classList.remove('active');
    });

    customOptions.forEach(option => {
      option.addEventListener('click', function(e) {
        e.stopPropagation();
        customOptions.forEach(opt => opt.classList.remove('selected'));
        this.classList.add('selected');
        
        const value = this.getAttribute('data-value');
        const label = this.querySelector('.option-label').textContent;
        const iconClass = this.querySelector('.option-icon').className;
        
        customSelectTrigger.querySelector('.selected-text').textContent = `${label} (${value === 'm2' ? 'm²' : value})`;
        const triggerIcon = customSelectTrigger.querySelector('.select-option-icon');
        triggerIcon.className = iconClass;
        triggerIcon.classList.remove('option-icon');
        triggerIcon.classList.add('select-option-icon');
        
        nativeSelect.value = value;
        nativeSelect.dispatchEvent(new Event('change'));
        customSelectContainer.classList.remove('active');
      });
    });

    nativeSelect.addEventListener('change', updateFormLayout);
    inputLargo.addEventListener('input', calculateResults);
    inputAncho.addEventListener('input', calculateResults);
    inputAlto.addEventListener('input', calculateResults);

    lightboxClose.addEventListener('click', () => {
      lightboxModal.classList.remove('active');
    });
    lightboxModal.addEventListener('click', (e) => {
      if (e.target === lightboxModal) {
        lightboxModal.classList.remove('active');
      }
    });

    form.addEventListener('submit', handleFormSubmit);
    btnNewObject.addEventListener('click', resetForm);

    // Pagination events
    btnPrevPage.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        renderObjectsTable();
      }
    });
    btnNextPage.addEventListener('click', () => {
      const totalPages = Math.ceil(savedObjects.length / ITEMS_PER_PAGE) || 1;
      if (currentPage < totalPages) {
        currentPage++;
        renderObjectsTable();
      }
    });

    btnExportAll.addEventListener('click', async () => {
      if (savedObjects.length === 0) {
        showToast('No hay objetos guardados para exportar.', 'error');
        return;
      }
      
      btnExportAll.disabled = true;
      const icon = btnExportAll.querySelector('i');
      icon.className = 'fa-solid fa-circle-notch fa-spin';
      
      try {
        await generateAllObjectsPDF();
        showToast('PDF completo exportado exitosamente', 'success');
      } catch (error) {
        console.error(error);
        showToast('Error al generar el PDF completo.', 'error');
      } finally {
        btnExportAll.disabled = false;
        icon.className = 'fa-solid fa-file-pdf';
      }
    });
  }

  // --- CAMERA HANDLING ---
  async function openCamera() {
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      cameraVideo.srcObject = cameraStream;
      uploadZone.classList.add('hidden');
      photoPreviewContainer.classList.add('hidden');
      cameraZone.classList.remove('hidden');
      showToast('Cámara activada', 'info');
    } catch (err) {
      console.error('Error accessing camera:', err);
      showToast('No se pudo acceder a la cámara. Verifica los permisos.', 'error');
    }
  }

  function captureFromCamera() {
    if (!cameraStream) return;

    const videoEl = cameraVideo;
    cameraCanvas.width = videoEl.videoWidth;
    cameraCanvas.height = videoEl.videoHeight;
    const ctx = cameraCanvas.getContext('2d');
    ctx.drawImage(videoEl, 0, 0, cameraCanvas.width, cameraCanvas.height);

    const dataUrl = cameraCanvas.toDataURL('image/jpeg', 0.85);
    currentPhoto = { src: dataUrl, rotation: 0 };

    closeCamera();
    updatePhotoPreview();
    showToast('Foto capturada correctamente', 'success');
  }

  function closeCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
    }
    cameraVideo.srcObject = null;
    cameraZone.classList.add('hidden');

    // Show the right zone
    if (currentPhoto) {
      uploadZone.classList.add('hidden');
      photoPreviewContainer.classList.remove('hidden');
    } else {
      uploadZone.classList.remove('hidden');
      photoPreviewContainer.classList.add('hidden');
    }
  }

  // --- PHOTO HANDLING ---
  function handlePhotoFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    processPhotoFile(file);
    photoInput.value = '';
  }

  function handleDroppedFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Por favor selecciona una imagen válida.', 'error');
      return;
    }
    processPhotoFile(file);
  }

  function processPhotoFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Por favor selecciona una imagen válida.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      currentPhoto = { src: ev.target.result, rotation: 0 };
      updatePhotoPreview();
      showToast('Foto cargada correctamente', 'success');
    };
    reader.readAsDataURL(file);
  }

  function updatePhotoPreview() {
    if (currentPhoto) {
      uploadZone.classList.add('hidden');
      photoPreviewContainer.classList.remove('hidden');
      photoPreviewImg.style.transform = `rotate(${currentPhoto.rotation}deg)`;
      photoPreviewImg.src = currentPhoto.src;
    } else {
      uploadZone.classList.remove('hidden');
      photoPreviewContainer.classList.add('hidden');
      photoPreviewImg.src = '';
    }
  }

  // --- DYNAMIC MEASUREMENT INPUTS LOGIC ---
  function updateFormLayout() {
    const unit = nativeSelect.value;
    
    if (unit === 'm' || unit === 'cm') {
      groupLargo.style.display = 'flex';
      groupAncho.style.display = 'flex';
      groupAlto.style.display = 'flex';
      groupCalculated.style.display = 'block';

      inputLargo.required = false;
      inputAncho.required = false;
      
      labelLargo.innerHTML = `Largo <span class="unit-label">(${unit})</span> <span class="muted">(opcional)</span>`;
      labelAncho.innerHTML = `Ancho <span class="unit-label">(${unit})</span> <span class="muted">(opcional)</span>`;
      labelAlto.innerHTML = `Altura <span class="unit-label">(${unit})</span> <span class="muted">(opcional)</span>`;

      inputLargo.placeholder = 'Opcional';
      inputAncho.placeholder = 'Opcional';
      inputAlto.placeholder = 'Opcional';
    } 
    else if (unit === 'm2') {
      groupLargo.style.display = 'flex';
      groupAncho.style.display = 'flex';
      groupAlto.style.display = 'flex';
      groupCalculated.style.display = 'block';

      inputLargo.required = false;
      inputAncho.required = false;

      labelLargo.innerHTML = `Largo (o Área) <span class="unit-label">(m / m²)</span> <span class="muted">(opcional)</span>`;
      labelAncho.innerHTML = `Ancho <span class="unit-label">(m)</span> <span class="muted">(opcional)</span>`;
      labelAlto.innerHTML = `Altura <span class="unit-label">(m)</span> <span class="muted">(opcional)</span>`;

      inputLargo.placeholder = 'Opcional';
      inputAncho.placeholder = 'Opcional';
      inputAlto.placeholder = 'Opcional';
    }
    
    calculateResults();
  }

  function calculateResults() {
    const unit = nativeSelect.value;
    const valLargo = parseFloat(inputLargo.value) || 0;
    const valAncho = parseFloat(inputAncho.value) || 0;
    const valAlto = parseFloat(inputAlto.value) || 0;

    if (valLargo <= 0 && valAncho <= 0 && valAlto <= 0) {
      calculatedValue.textContent = '-';
      return;
    }

    if (unit === 'm' || unit === 'cm') {
      if (valLargo > 0 && valAncho > 0) {
        const area = valLargo * valAncho;
        const volume = area * valAlto;
        let areaText = `${area.toFixed(2)} ${unit}²`;
        let volText = valAlto > 0 ? ` | Vol: ${volume.toFixed(3)} ${unit}³` : '';
        calculatedValue.textContent = `${areaText}${volText}`;
      } else {
        calculatedValue.textContent = '-';
      }
    } 
    else if (unit === 'm2') {
      if (valLargo > 0 && valAncho > 0) {
        const area = valLargo * valAncho;
        const volume = area * valAlto;
        let areaText = `${area.toFixed(2)} m²`;
        let volText = valAlto > 0 ? ` | Vol: ${volume.toFixed(3)} m³` : '';
        calculatedValue.textContent = `${areaText}${volText}`;
      } else if (valLargo > 0) {
        const area = valLargo;
        const volume = area * valAlto;
        let areaText = `${area.toFixed(2)} m²`;
        let volText = valAlto > 0 ? ` | Vol: ${volume.toFixed(3)} m³` : '';
        calculatedValue.textContent = `${areaText}${volText}`;
      } else {
        calculatedValue.textContent = '-';
      }
    }
  }

  // --- SAVE OBJECT ---
  function handleFormSubmit(e) {
    e.preventDefault();

    if (!currentPhoto) {
      showToast('Por favor, añade la foto del objeto.', 'error');
      uploadZone.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const title = objectTitleInput.value.trim();
    if (!title) {
      showToast('Por favor, ingresa un título para el objeto.', 'error');
      return;
    }

    const unit = nativeSelect.value;
    const largo = parseFloat(inputLargo.value) || 0;
    const ancho = parseFloat(inputAncho.value) || 0;
    const alto = parseFloat(inputAlto.value) || 0;

    const existingIndex = savedObjects.findIndex(obj => 
      obj.title.toLowerCase() === title.toLowerCase() && obj.id !== editingObjectId
    );

    if (existingIndex !== -1) {
      showToast(`Ya existe un objeto con el título "${title}". Usa otro título.`, 'error');
      return;
    }

    const objectData = {
      id: editingObjectId || generateId(),
      title: title,
      unit: unit,
      largo: largo,
      ancho: ancho,
      alto: alto,
      photo: JSON.parse(JSON.stringify(currentPhoto))
    };

    if (editingObjectId) {
      const idx = savedObjects.findIndex(obj => obj.id === editingObjectId);
      if (idx !== -1) {
        savedObjects[idx] = objectData;
        showToast(`Objeto "${title}" actualizado con éxito.`, 'success');
      } else {
        savedObjects.push(objectData);
        showToast(`Objeto "${title}" guardado con éxito.`, 'success');
      }
    } else {
      savedObjects.push(objectData);
      showToast(`Objeto "${title}" guardado con éxito.`, 'success');
    }

    localStorage.setItem('arquiplanos_objects', JSON.stringify(savedObjects));
    resetForm();
    renderObjectsTable();
  }

  function resetForm() {
    editingObjectId = null;
    currentPhoto = null;
    
    form.reset();
    
    formModeTitle.innerHTML = '<i class="fa-solid fa-sliders"></i> Datos del Objeto';
    formModeSubtitle.textContent = 'Registra las dimensiones y especificaciones';
    editIndicatorBadge.classList.add('hidden');
    btnSaveObject.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar Objeto';

    const mOption = Array.from(customOptions).find(opt => opt.getAttribute('data-value') === 'm');
    if (mOption) {
      mOption.click();
    }

    updateFormLayout();
    updatePhotoPreview();
  }

  // --- SAVED OBJECTS TABLE RENDERING (WITH PAGINATION) ---
  function renderObjectsTable() {
    objectsTableBody.innerHTML = '';
    savedCounter.textContent = `${savedObjects.length} Objeto(s) Guardados`;

    const totalPages = Math.ceil(savedObjects.length / ITEMS_PER_PAGE) || 1;
    if (currentPage > totalPages) currentPage = totalPages;

    if (savedObjects.length === 0) {
      objectsTableBody.innerHTML = `
        <tr class="empty-row-placeholder">
          <td colspan="4" class="text-center text-muted">
            <i class="fa-solid fa-folder-closed placeholder-icon"></i>
            <p>No hay objetos guardados. Registra tu primer objeto arriba.</p>
           </td>
         </tr>
      `;
      updatePaginationUI(1, 1);
      return;
    }

    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIdx = Math.min(startIdx + ITEMS_PER_PAGE, savedObjects.length);
    const pageItems = savedObjects.slice(startIdx, endIdx);

    pageItems.forEach(obj => {
      const row = document.createElement('tr');

      const thumbsHtml = obj.photo
        ? `<img src="${obj.photo.src}" class="table-mini-thumb" style="transform: rotate(${obj.photo.rotation}deg);">`
        : '<span class="text-muted">—</span>';

      let dimText = '';
      if (obj.unit === 'm' || obj.unit === 'cm') {
        if (obj.largo > 0 && obj.ancho > 0) {
          const area = obj.largo * obj.ancho;
          dimText = `${obj.largo.toFixed(2)}${obj.unit} x ${obj.ancho.toFixed(2)}${obj.unit} (Área: ${area.toFixed(2)}${obj.unit}²)`;
          if (obj.alto > 0) {
            dimText += `<br><small class="text-muted">Altura: ${obj.alto.toFixed(2)}${obj.unit} (Vol: ${(area * obj.alto).toFixed(3)}${obj.unit}³)</small>`;
          }
        } else if (obj.largo > 0) {
          dimText = `Largo: ${obj.largo.toFixed(2)}${obj.unit}`;
          if (obj.alto > 0) {
            dimText += `<br><small class="text-muted">Altura: ${obj.alto.toFixed(2)}${obj.unit}</small>`;
          }
        } else if (obj.ancho > 0) {
          dimText = `Ancho: ${obj.ancho.toFixed(2)}${obj.unit}`;
          if (obj.alto > 0) {
            dimText += `<br><small class="text-muted">Altura: ${obj.alto.toFixed(2)}${obj.unit}</small>`;
          }
        } else if (obj.alto > 0) {
          dimText = `Altura: ${obj.alto.toFixed(2)}${obj.unit}`;
        } else {
          dimText = '<span class="text-muted">Sin medidas</span>';
        }
      } else if (obj.unit === 'm2') {
        if (obj.largo > 0 && obj.ancho > 0) {
          const area = obj.largo * obj.ancho;
          dimText = `${obj.largo.toFixed(2)}m x ${obj.ancho.toFixed(2)}m (Área: ${area.toFixed(2)} m²)`;
          if (obj.alto > 0) {
            dimText += `<br><small class="text-muted">Altura: ${obj.alto.toFixed(2)}m (Vol: ${(area * obj.alto).toFixed(3)}m³)</small>`;
          }
        } else if (obj.largo > 0) {
          dimText = `Área: ${obj.largo.toFixed(2)} m²`;
          if (obj.alto > 0) {
            dimText += `<br><small class="text-muted">Altura: ${obj.alto.toFixed(2)}m (Vol: ${(obj.largo * obj.alto).toFixed(3)}m³)</small>`;
          }
        } else if (obj.ancho > 0) {
          dimText = `Ancho: ${obj.ancho.toFixed(2)} m`;
          if (obj.alto > 0) {
            dimText += `<br><small class="text-muted">Altura: ${obj.alto.toFixed(2)}m</small>`;
          }
        } else if (obj.alto > 0) {
          dimText = `Altura: ${obj.alto.toFixed(2)} m`;
        } else {
          dimText = '<span class="text-muted">Sin medidas</span>';
        }
      }

      row.innerHTML = `
        <td style="font-weight: 600;">${escapeHtml(obj.title)}</td>
        <td>${dimText}</td>
        <td>${thumbsHtml}</td>
        <td class="actions-cell">
          <button type="button" class="btn btn-secondary btn-table-action btn-edit" title="Editar Objeto">
            <i class="fa-solid fa-pen-to-square"></i> Editar
          </button>
          <button type="button" class="btn btn-danger btn-table-action btn-delete" title="Eliminar Objeto">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      `;

      row.querySelector('.btn-edit').addEventListener('click', () => loadObjectForEditing(obj));
      row.querySelector('.btn-delete').addEventListener('click', () => deleteSavedObject(obj.id));

      objectsTableBody.appendChild(row);
    });

    updatePaginationUI(currentPage, totalPages);
  }

  function updatePaginationUI(current, total) {
    paginationText.textContent = `Página ${current} de ${total}`;
    btnPrevPage.disabled = current <= 1;
    btnNextPage.disabled = current >= total;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
      if (m === '&') return '&amp;';
      if (m === '<') return '&lt;';
      if (m === '>') return '&gt;';
      return m;
    });
  }

  function loadObjectForEditing(obj) {
    editingObjectId = obj.id;
    
    formModeTitle.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Editar Objeto';
    formModeSubtitle.textContent = `Modificando especificaciones de "${obj.title}"`;
    editIndicatorBadge.classList.remove('hidden');
    btnSaveObject.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar Cambios';

    objectTitleInput.value = obj.title;
    
    const optionEl = Array.from(customOptions).find(opt => opt.getAttribute('data-value') === obj.unit);
    if (optionEl) {
      optionEl.click();
    }
    
    inputLargo.value = obj.largo || '';
    inputAncho.value = obj.ancho || '';
    inputAlto.value = obj.alto || '';

    currentPhoto = obj.photo ? JSON.parse(JSON.stringify(obj.photo)) : null;
    
    updateFormLayout();
    updatePhotoPreview();

    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Cargado "${obj.title}" para editar`, 'info');
  }

  function deleteSavedObject(id) {
    if (confirm('¿Estás seguro de que deseas eliminar este objeto de tu colección?')) {
      savedObjects = savedObjects.filter(obj => obj.id !== id);
      localStorage.setItem('arquiplanos_objects', JSON.stringify(savedObjects));
      renderObjectsTable();
      showToast('Objeto eliminado de la colección.', 'info');
      
      if (editingObjectId === id) {
        resetForm();
      }
    }
  }

  // --- HELPERS ---
  function generateId() {
    return '_' + Math.random().toString(36).substr(2, 9);
  }

  function loadImgElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = src;
    });
  }

  function getRotatedImageBase64(imageEl, rotationAngle) {
    if (rotationAngle === 0) return imageEl.src;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (rotationAngle === 90 || rotationAngle === 270) {
      canvas.width = imageEl.naturalHeight;
      canvas.height = imageEl.naturalWidth;
    } else {
      canvas.width = imageEl.naturalWidth;
      canvas.height = imageEl.naturalHeight;
    }
    
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotationAngle * Math.PI) / 180);
    ctx.drawImage(imageEl, -imageEl.naturalWidth / 2, -imageEl.naturalHeight / 2);
    
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  // --- PDF GENERATION (2 objects per page, photo left + measurements right) ---
  async function generateAllObjectsPDF() {
    const { jsPDF } = window.jspdf;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pdfW = 210;
    const pdfH = 297;
    const marginMm = 10;
    const printableW = pdfW - (2 * marginMm);
    const innerPad = 4; // inner padding from page border

    const today = new Date();
    const dateString = today.toLocaleDateString('es-ES', { 
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    // Layout constants
    const headerHeight = 18;      // space for top header (bar + title + date + line)
    const footerHeight = 12;      // reserved for footer
    const objectGap = 6;          // gap between two object blocks
    const availableH = pdfH - (2 * marginMm) - headerHeight - footerHeight;
    const slotHeight = (availableH - objectGap) / 2; // height per object slot

    // Column layout for side-by-side
    const leftColWidth = printableW * 0.44;
    const gutterWidth = 6;
    const rightColWidth = printableW - leftColWidth - gutterWidth - (2 * innerPad);
    const leftX = marginMm + innerPad;
    const rightX = leftX + leftColWidth + gutterWidth;

    // Group objects in pairs (2 per page)
    const totalPages = Math.ceil(savedObjects.length / 2);

    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      if (pageIdx > 0) {
        doc.addPage();
      }

      // --- PAGE HEADER ---
      let headerY = marginMm + 6;
      doc.setFillColor(30, 41, 59);
      doc.rect(marginMm, marginMm, printableW, 3, 'F');
      headerY += 4;

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.text('REPORTE TÉCNICO DE OBRA', marginMm + innerPad, headerY);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generado: ${dateString}`, pdfW - marginMm - innerPad, headerY, { align: 'right' });

      headerY += 4;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(marginMm + innerPad, headerY, pdfW - marginMm - innerPad, headerY);

      // --- RENDER UP TO 2 OBJECTS ON THIS PAGE ---
      const objStartIndex = pageIdx * 2;
      const objsOnPage = savedObjects.slice(objStartIndex, objStartIndex + 2);

      for (let slotIdx = 0; slotIdx < objsOnPage.length; slotIdx++) {
        const obj = objsOnPage[slotIdx];
        const globalIdx = objStartIndex + slotIdx;

        // Calculate Y origin for this slot
        const slotOriginY = marginMm + headerHeight + (slotIdx * (slotHeight + objectGap));

        // --- Object Title ---
        let currentY = slotOriginY + 2;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(30, 41, 59);
        doc.text(`${globalIdx + 1}. ${obj.title.toUpperCase()}`, leftX, currentY);
        currentY += 6;

        const contentStartY = currentY;
        const maxContentH = slotHeight - 10; // leave room for title and bottom padding

        // --- LEFT COLUMN: Photo ---
        if (obj.photo) {
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(100, 116, 139);
          doc.text('FOTOGRAFÍA', leftX, contentStartY);

          const photoStartY = contentStartY + 3;
          const maxPhotoW = leftColWidth - 2;
          const maxPhotoH = maxContentH - 6; // fill the slot height

          try {
            const origImg = await loadImgElement(obj.photo.src);
            const rotatedSrc = getRotatedImageBase64(origImg, obj.photo.rotation);
            const rotatedImg = await loadImgElement(rotatedSrc);
            
            const ratio = rotatedImg.naturalWidth / rotatedImg.naturalHeight;

            let finalW = maxPhotoW;
            let finalH = maxPhotoW / ratio;

            if (finalH > maxPhotoH) {
              finalH = maxPhotoH;
              finalW = maxPhotoH * ratio;
            }

            // Ensure photo doesn't exceed left column width
            if (finalW > maxPhotoW) {
              finalW = maxPhotoW;
              finalH = maxPhotoW / ratio;
            }

            const centeredX = leftX + ((maxPhotoW - finalW) / 2);

            // Photo background frame
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.2);
            doc.rect(leftX, photoStartY, maxPhotoW, finalH + 4, 'FD');

            doc.addImage(rotatedSrc, 'JPEG', centeredX, photoStartY + 2, finalW, finalH);
          } catch (e) {
            console.error('Error adding image to PDF', e);
          }
        }

        // --- RIGHT COLUMN: Measurements Table ---
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('ESPECIFICACIONES TÉCNICAS', rightX, contentStartY);

        const tableStartY = contentStartY + 3;

        // Build measurement rows
        let rows = [];
        if (obj.unit === 'm' || obj.unit === 'cm') {
          rows.push(['Unidad de Medida', obj.unit === 'm' ? 'Metros (m)' : 'Centímetros (cm)']);
          if (obj.largo > 0) {
            rows.push(['Largo', `${obj.largo.toFixed(2)} ${obj.unit}`]);
          }
          if (obj.ancho > 0) {
            rows.push(['Ancho', `${obj.ancho.toFixed(2)} ${obj.unit}`]);
          }
          if (obj.alto > 0) {
            rows.push(['Altura', `${obj.alto.toFixed(2)} ${obj.unit}`]);
          }
          if (obj.largo > 0 && obj.ancho > 0) {
            const area = obj.largo * obj.ancho;
            rows.push(['Área Superficial', `${area.toFixed(2)} ${obj.unit}²`]);
            if (obj.alto > 0) {
              rows.push(['Volumen', `${(area * obj.alto).toFixed(3)} ${obj.unit}³`]);
            }
          }
          if (obj.largo <= 0 && obj.ancho <= 0 && obj.alto <= 0) {
            rows.push(['Medidas', 'Sin medidas registradas']);
          }
        } else if (obj.unit === 'm2') {
          rows.push(['Unidad de Medida', 'Metros Cuadrados (m²)']);
          if (obj.largo > 0 && obj.ancho > 0) {
            rows.push(['Largo', `${obj.largo.toFixed(2)} m`]);
            rows.push(['Ancho', `${obj.ancho.toFixed(2)} m`]);
            const area = obj.largo * obj.ancho;
            rows.push(['Área Registrada', `${area.toFixed(2)} m²`]);
            if (obj.alto > 0) {
              rows.push(['Altura', `${obj.alto.toFixed(2)} m`]);
              rows.push(['Volumen', `${(area * obj.alto).toFixed(3)} m³`]);
            }
          } else {
            if (obj.largo > 0) {
              rows.push(['Área Registrada', `${obj.largo.toFixed(2)} m²`]);
            }
            if (obj.alto > 0) {
              rows.push(['Altura', `${obj.alto.toFixed(2)} m`]);
              if (obj.largo > 0) {
                rows.push(['Volumen', `${(obj.largo * obj.alto).toFixed(3)} m³`]);
              }
            }
          }
          if (obj.largo <= 0 && obj.ancho <= 0 && obj.alto <= 0) {
            rows.push(['Medidas', 'Sin medidas registradas']);
          }
        }
        rows.push(['Foto Adjuntada', obj.photo ? 'Sí (1 imagen)' : 'No']);

        const colW1 = rightColWidth * 0.45;
        const colW2 = rightColWidth * 0.55;
        const totalTableW = colW1 + colW2;

        // Dynamically calculate row height to fill available space
        const totalRows = rows.length + 1; // +1 for header
        const availTableH = maxContentH - 6;
        const rowH = Math.min(Math.max(availTableH / totalRows, 6), 12); // clamp between 6-12mm

        const lightBg = [248, 250, 252];

        // Table header row
        doc.setFillColor(30, 41, 59);
        doc.rect(rightX, tableStartY, totalTableW, rowH, 'F');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        const headerTextY = tableStartY + (rowH / 2) + 1.5;
        doc.text('Parámetro Técnico', rightX + 3, headerTextY);
        doc.text('Especificación', rightX + colW1 + 3, headerTextY);

        let tableY = tableStartY + rowH;

        // Data rows
        doc.setFontSize(8);
        rows.forEach((row, idx) => {
          doc.setFillColor(...(idx % 2 === 0 ? lightBg : [255, 255, 255]));
          doc.rect(rightX, tableY, totalTableW, rowH, 'F');
          
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.15);
          doc.line(rightX, tableY + rowH, rightX + totalTableW, tableY + rowH);
          
          const textY = tableY + (rowH / 2) + 1.5;
          
          doc.setFont('Helvetica', 'bold');
          doc.setTextColor(30, 41, 59);
          doc.text(row[0], rightX + 3, textY);
          
          doc.setFont('Helvetica', 'normal');
          doc.setTextColor(71, 85, 105);
          doc.text(row[1], rightX + colW1 + 3, textY);
          
          tableY += rowH;
        });

        // --- Divider line between objects (only after first object if there's a second) ---
        if (slotIdx === 0 && objsOnPage.length > 1) {
          const dividerY = slotOriginY + slotHeight + (objectGap / 2);
          doc.setDrawColor(200, 210, 220);
          doc.setLineWidth(0.3);
          doc.setLineDashPattern([2, 2], 0);
          doc.line(marginMm + innerPad, dividerY, pdfW - marginMm - innerPad, dividerY);
          doc.setLineDashPattern([], 0); // reset dash
        }
      }
    }

    // --- Add page borders and footer to all pages ---
    const finalTotalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= finalTotalPages; i++) {
      doc.setPage(i);
      
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.25);
      doc.rect(marginMm, marginMm, printableW, pdfH - (2 * marginMm));

      const footerY = pdfH - marginMm - 8;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(marginMm + innerPad, footerY, pdfW - marginMm - innerPad, footerY);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Reporte técnico e imágenes de la colección de objetos de obra.', marginMm + innerPad, footerY + 4.5);
      doc.text(`Página ${i} de ${finalTotalPages}`, pdfW - marginMm - innerPad, footerY + 4.5, { align: 'right' });
    }

    doc.save(`reporte_coleccion_completa.pdf`);
  }
});