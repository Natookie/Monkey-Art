const SaveDisplay = (() => {
    let initialized = false;
    let processingTimeout = null;
    let selectedColors = [];

    const getSavedPalettesElement = () => {
        return document.getElementById('savedPalettesList');
    };

    const init = () => {
        if (initialized) return;
        initialized = true;

        console.log('SaveDisplay initializing...');

        createPaletteBuilderUI();
        createImageUploadUI();

        document.addEventListener('paletteSaved', () => {
            refreshUI();
        });

        console.log('SaveDisplay initialized');
    };

    // =============================================
    // PALETTE BUILDER UI
    // =============================================

    const createPaletteBuilderUI = () => {
        const container = getSavedPalettesElement();
        if (!container) return;

        if (document.getElementById('paletteBuilder')) {
            return;
        }

        const builder = document.createElement('div');
        builder.id = 'paletteBuilder';
        builder.className = 'palette-builder';

        const header = document.createElement('div');
        header.className = 'palette-builder-header';
        header.innerHTML = `
            <strong>Build Your Palette</strong>
            <div class="palette-builder-header-right">
                <span class="palette-builder-count" id="paletteBuilderCount">0 colors</span>
                <button class="palette-builder-reset-btn" id="paletteBuilderReset" title="Clear all colors">
                    <i class="fas fa-sync-alt"></i>
                </button>
            </div>
        `;

        const chipsContainer = document.createElement('div');
        chipsContainer.id = 'paletteChipsContainer';
        chipsContainer.className = 'palette-chips-container empty';
        chipsContainer.innerHTML = `<span class="palette-chips-placeholder">Click a color below or add from image</span>`;

        const inputRow = document.createElement('div');
        inputRow.className = 'palette-input-row';

        const colorPicker = document.createElement('input');
        colorPicker.id = 'paletteColorPicker';
        colorPicker.type = 'color';
        colorPicker.className = 'palette-color-picker';
        colorPicker.value = '#FF5733';

        const hexInput = document.createElement('input');
        hexInput.id = 'paletteHexInput';
        hexInput.type = 'text';
        hexInput.className = 'palette-hex-input';
        hexInput.placeholder = '#FF5733';

        const addBtn = document.createElement('button');
        addBtn.id = 'paletteAddBtn';
        addBtn.className = 'palette-add-btn';
        addBtn.innerHTML = '<i class="fas fa-plus"></i> Add';

        inputRow.appendChild(colorPicker);
        inputRow.appendChild(hexInput);
        inputRow.appendChild(addBtn);

        const actionsRow = document.createElement('div');
        actionsRow.className = 'palette-actions-row';

        const saveBtn = document.createElement('button');
        saveBtn.id = 'paletteSaveBtn';
        saveBtn.className = 'palette-save-btn';
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Palette';
        saveBtn.disabled = true;

        const clearBtn = document.createElement('button');
        clearBtn.id = 'paletteClearBtn';
        clearBtn.className = 'palette-clear-btn';
        clearBtn.innerHTML = '<i class="fas fa-trash"></i> Clear';
        clearBtn.disabled = true;

        actionsRow.appendChild(saveBtn);
        actionsRow.appendChild(clearBtn);

        builder.appendChild(header);
        builder.appendChild(chipsContainer);
        builder.appendChild(inputRow);
        builder.appendChild(actionsRow);

        container.appendChild(builder);

        colorPicker.addEventListener('input', (e) => {
            hexInput.value = e.target.value.toUpperCase();
        });

        hexInput.addEventListener('input', (e) => {
            const val = e.target.value.trim();
            if (val.startsWith('#') && (val.length === 4 || val.length === 7)) {
                const normalized = normalizeHex(val);
                if (normalized) {
                    colorPicker.value = normalized;
                }
            }
        });

        hexInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addColorFromPicker();
            }
        });

        addBtn.addEventListener('click', addColorFromPicker);
        saveBtn.addEventListener('click', openSaveDialog);
        clearBtn.addEventListener('click', clearPaletteBuilder);
        document.getElementById('paletteBuilderReset').addEventListener('click', clearPaletteBuilder);
    };

    const addColorFromPicker = () => {
        const hexInput = document.getElementById('paletteHexInput');
        const colorPicker = document.getElementById('paletteColorPicker');
        
        let color = hexInput.value.trim();
        if (!color) color = colorPicker.value;
        
        const normalized = normalizeHex(color);
        if (normalized) {
            addColorToPaletteBuilder(normalized);
            hexInput.value = '';
            hexInput.focus();
        } else {
            if (typeof Toast !== 'undefined') {
                Toast.warning('Invalid color format', 1500);
            }
        }
    };

    const addColorToPaletteBuilder = (color) => {
        const normalized = normalizeHex(color);
        if (!normalized) return;

        if (selectedColors.includes(normalized)) {
            if (typeof Toast !== 'undefined') {
                Toast.info('Color already in palette', 1500);
            }
            return;
        }

        if (selectedColors.length >= 10) {
            if (typeof Toast !== 'undefined') {
                Toast.warning('Maximum 10 colors per palette', 1500);
            }
            return;
        }

        selectedColors.push(normalized);
        renderPaletteChips();
    };

    const removeColorFromPalette = (index) => {
        selectedColors.splice(index, 1);
        renderPaletteChips();
    };

    const renderPaletteChips = () => {
        const container = document.getElementById('paletteChipsContainer');
        const countDisplay = document.getElementById('paletteBuilderCount');
        const saveBtn = document.getElementById('paletteSaveBtn');
        const clearBtn = document.getElementById('paletteClearBtn');

        if (!container) return;

        if (selectedColors.length === 0) {
            container.className = 'palette-chips-container empty';
            container.innerHTML = `<span class="palette-chips-placeholder">Click a color below or add from image</span>`;
            if (countDisplay) {
                countDisplay.textContent = '0 colors';
                countDisplay.classList.remove('has-colors');
            }
            if (saveBtn) saveBtn.disabled = true;
            if (clearBtn) clearBtn.disabled = true;
            return;
        }

        container.className = 'palette-chips-container';
        container.innerHTML = selectedColors.map((color, index) => `
            <span class="palette-chip" style="background: ${color};">
                <span class="palette-chip-swatch" style="background: ${color};"></span>
                <span class="palette-chip-label" style="color: ${getContrastColor(color)};">${color}</span>
                <button class="palette-chip-remove" data-index="${index}" style="color: ${getContrastColor(color)};" title="Remove color">×</button>
            </span>
        `).join('');

        container.querySelectorAll('.palette-chip-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(btn.dataset.index);
                removeColorFromPalette(index);
            });
        });

        if (countDisplay) {
            countDisplay.textContent = `${selectedColors.length} color${selectedColors.length !== 1 ? 's' : ''}`;
            countDisplay.classList.add('has-colors');
        }
        if (saveBtn) saveBtn.disabled = false;
        if (clearBtn) clearBtn.disabled = false;
    };

    const getContrastColor = (hex) => {
        const rgb = hexToRgb(hex);
        if (!rgb) return '#000000';
        const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
        return luminance > 0.5 ? '#000000' : '#FFFFFF';
    };

    const hexToRgb = (hex) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    };

    const clearPaletteBuilder = () => {
        if (selectedColors.length === 0) return;
        
        if (typeof Toast !== 'undefined') {
            Toast.info('Palette cleared', 1000);
        }
        selectedColors = [];
        renderPaletteChips();
    };

    const openSaveDialog = () => {
        if (selectedColors.length === 0) {
            if (typeof Toast !== 'undefined') {
                Toast.warning('Add at least one color', 1500);
            }
            return;
        }

        const currentState = AppState.getState();
        const isDuplicate = currentState.savedPalettes.some(p => 
            p.colors.length === selectedColors.length && 
            p.colors.every((c, i) => c === selectedColors[i])
        );

        if (isDuplicate) {
            if (typeof Toast !== 'undefined') {
                Toast.warning('This palette already exists!', 2000);
            }
            return;
        }

        if (typeof SavePaletteDialog === 'undefined') {
            console.warn('SavePaletteDialog not available');
            if (typeof Toast !== 'undefined') {
                Toast.error('Save dialog not available', 2000);
            }
            return;
        }

        const dialog = new SavePaletteDialog({
            colors: [...selectedColors],
            source: 'manual',
        });

        dialog.onSaveCallback(() => {
            selectedColors = [];
            renderPaletteChips();
            
            if (typeof Toast !== 'undefined') {
                Toast.success('Palette saved!', 1500);
            }
        });

        dialog.open();
    };

    const createImageUploadUI = () => {
        const container = getSavedPalettesElement();
        if (!container) return;

        if (document.getElementById('imageUploadWrapper')) {
            return;
        }

        const wrapper = document.createElement('div');
        wrapper.id = 'imageUploadWrapper';
        wrapper.className = 'image-upload-wrapper';

        const dropZone = document.createElement('div');
        dropZone.id = 'imageDropZone';
        dropZone.className = 'image-drop-zone';
        dropZone.setAttribute('role', 'button');
        dropZone.setAttribute('tabindex', '0');
        dropZone.setAttribute('aria-label', 'Drop image here or click to upload');
        dropZone.innerHTML = getDropZoneHTML('idle');

        const fileInput = document.createElement('input');
        fileInput.id = 'imageFileInput';
        fileInput.type = 'file';
        fileInput.className = 'hidden';
        fileInput.accept = 'image/png,image/jpeg';
        fileInput.setAttribute('aria-label', 'Choose image file');

        const imagePreview = document.createElement('div');
        imagePreview.id = 'imagePreview';
        imagePreview.className = 'image-preview hidden';

        const previewImg = document.createElement('img');
        previewImg.id = 'previewImage';
        previewImg.alt = 'Uploaded image preview';

        const previewClose = document.createElement('button');
        previewClose.className = 'image-preview-close';
        previewClose.innerHTML = '&times;';
        previewClose.setAttribute('aria-label', 'Remove image');
        previewClose.addEventListener('click', resetImageUpload);

        imagePreview.appendChild(previewImg);
        imagePreview.appendChild(previewClose);

        const error = document.createElement('div');
        error.id = 'imageUploadError';
        error.className = 'image-upload-error hidden';
        error.setAttribute('role', 'alert');

        wrapper.appendChild(dropZone);
        wrapper.appendChild(fileInput);
        wrapper.appendChild(imagePreview);
        wrapper.appendChild(error);

        container.appendChild(wrapper);

        dropZone.addEventListener('click', handleDropZoneClick);
        dropZone.addEventListener('dragover', handleDragOver);
        dropZone.addEventListener('dragleave', handleDragLeave);
        dropZone.addEventListener('drop', handleDrop);
        dropZone.addEventListener('keydown', handleDropZoneKeydown);
        fileInput.addEventListener('change', handleFileSelect);
    };

    const getDropZoneHTML = (state, message = '', colors = []) => {
        const states = {
            idle: `
                <div class="drop-zone-content">
                    <i class="fas fa-image" aria-hidden="true"></i>
                    <p>Drop image here or <strong>click to upload</strong></p>
                    <small>PNG, JPEG (extract colors from image)</small>
                </div>
            `,
            processing: `
                <div class="drop-zone-content">
                    <i class="fas fa-spinner fa-spin" aria-hidden="true"></i>
                    <p>Processing image...</p>
                    <small>Extracting colors</small>
                </div>
            `,
            ready: `
                <div class="drop-zone-content">
                    <i class="fas fa-check-circle" aria-hidden="true"></i>
                    <p>Colors extracted!</p>
                    <div class="color-chips-grid">
                        ${colors.map(c => `<span class="color-chip" style="background:${c};" title="${c}"></span>`).join('')}
                    </div>
                    <small class="extracted-info">${colors.length} colors extracted. They will be added to your palette above.</small>
                </div>
            `,
            error: `
                <div class="drop-zone-content">
                    <i class="fas fa-exclamation-circle" aria-hidden="true"></i>
                    <p>${message}</p>
                    <small>Click to try again</small>
                </div>
            `
        };
        return states[state] || states.idle;
    };

    const resetDropZone = (state = 'idle', message = '', colors = []) => {
        const dropZone = document.getElementById('imageDropZone');
        if (dropZone) {
            dropZone.className = 'image-drop-zone';
            dropZone.innerHTML = getDropZoneHTML(state, message, colors);
        }
    };

    const resetImageUpload = () => {
        const fileInput = document.getElementById('imageFileInput');
        if (fileInput) fileInput.value = '';

        const preview = document.getElementById('imagePreview');
        if (preview) preview.classList.add('hidden');

        const previewImg = document.getElementById('previewImage');
        if (previewImg) previewImg.src = '';

        const error = document.getElementById('imageUploadError');
        if (error) {
            error.textContent = '';
            error.classList.add('hidden');
        }

        resetDropZone('idle');
    };

    const handleDropZoneClick = () => {
        const dropZone = document.getElementById('imageDropZone');
        if (dropZone && dropZone.classList.contains('processing')) {
            return;
        }
        document.getElementById('imageFileInput')?.click();
    };

    const handleDropZoneKeydown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleDropZoneClick();
        }
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        event.stopPropagation();
        const dropZone = document.getElementById('imageDropZone');
        if (dropZone && !dropZone.classList.contains('processing')) {
            dropZone.classList.add('drag-over');
        }
    };

    const handleDragLeave = (event) => {
        event.preventDefault();
        event.stopPropagation();
        const dropZone = document.getElementById('imageDropZone');
        if (dropZone) {
            dropZone.classList.remove('drag-over');
        }
    };

    const handleDrop = (event) => {
        event.preventDefault();
        event.stopPropagation();

        const dropZone = document.getElementById('imageDropZone');
        if (dropZone) {
            dropZone.classList.remove('drag-over');
            if (dropZone.classList.contains('processing')) {
                return;
            }
        }

        const files = event.dataTransfer?.files;
        if (files && files.length > 0) {
            processImageFile(files[0]);
        }
    };

    const handleFileSelect = (event) => {
        const files = event.target.files;
        if (files && files.length > 0) {
            processImageFile(files[0]);
        }
    };

    const processImageFile = (file) => {
        if (!['image/png', 'image/jpeg'].includes(file.type)) {
            showImageError('Please upload a PNG or JPEG image');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showImageError('File size must be less than 5MB');
            return;
        }

        resetDropZone('processing');
        const dropZone = document.getElementById('imageDropZone');
        if (dropZone) dropZone.classList.add('processing');

        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('imagePreview');
            const previewImg = document.getElementById('previewImage');
            if (preview && previewImg) {
                previewImg.src = e.target.result;
                preview.classList.remove('hidden');
            }
        };
        reader.readAsDataURL(file);

        const imgReader = new FileReader();
        imgReader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                setTimeout(() => {
                    extractColorsFromImage(img, file.name);
                }, 300);
            };
            img.onerror = () => {
                showImageError('Failed to load image');
                resetDropZone('error', 'Failed to load image');
            };
            img.src = event.target.result;
        };
        imgReader.onerror = () => {
            showImageError('Failed to read file');
            resetDropZone('error', 'Failed to read file');
        };

        imgReader.readAsDataURL(file);
    };

    const extractColorsFromImage = (img, fileName) => {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 50;
            canvas.height = 50;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 50, 50);

            const imageData = ctx.getImageData(0, 0, 50, 50);
            const data = imageData.data;

            const colors = {};
            for (let i = 0; i < data.length; i += 4) {
                const r = Math.round(data[i] / 32) * 32;
                const g = Math.round(data[i + 1] / 32) * 32;
                const b = Math.round(data[i + 2] / 32) * 32;
                const hex = rgbToHex(r, g, b);

                colors[hex] = (colors[hex] || 0) + 1;
            }

            const sortedColors = Object.entries(colors)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([hex]) => hex);

            if (sortedColors.length === 0) {
                showImageError('Could not extract colors from image');
                resetDropZone('error', 'Could not extract colors');
                return;
            }

            resetDropZone('ready', '', sortedColors);

            sortedColors.forEach(color => {
                addColorToPaletteBuilder(color);
            });

            showImageSuccess(`Added ${sortedColors.length} colors from "${fileName}" to your palette!`);

            if (processingTimeout) clearTimeout(processingTimeout);
            processingTimeout = setTimeout(() => {
                resetImageUpload();
            }, 6000);

        } catch (error) {
            console.error('Error extracting colors:', error);
            showImageError('Failed to extract colors from image');
            resetDropZone('error', 'Failed to extract colors');
        }
    };

    const showImageError = (message) => {
        const errorEl = document.getElementById('imageUploadError');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.classList.remove('hidden');
            
            setTimeout(() => {
                errorEl.classList.add('hidden');
            }, 4000);
        }
    };

    const showImageSuccess = (message) => {
        if (typeof Toast !== 'undefined') {
            Toast.success(message, 2000);
        }

        const errorEl = document.getElementById('imageUploadError');
        if (errorEl) {
            errorEl.classList.add('hidden');
        }
    };

    const rgbToHex = (r, g, b) => {
        const toHex = (x) => {
            const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };
        return '#' + toHex(r) + toHex(g) + toHex(b);
    };

    const normalizeHex = (hex) => {
        hex = hex.trim();

        if (hex.startsWith('#')) {
            hex = hex.substring(1);
        }

        if (!hex.match(/^[0-9a-fA-F]{3}$/) && !hex.match(/^[0-9a-fA-F]{6}$/)) {
            return null;
        }

        if (hex.length === 3) {
            hex = hex
                .split('')
                .map((c) => c + c)
                .join('');
        }

        return '#' + hex.toUpperCase();
    };

    const refreshUI = () => {
        if (window.__exploreDisplay && window.__exploreDisplay.refreshSavedPalettes) {
            window.__exploreDisplay.refreshSavedPalettes();
        }
        
        if (window.__savedListWidget && window.__savedListWidget.refresh) {
            window.__savedListWidget.refresh();
        }
    };

    return {
        init,
    };
})();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        SaveDisplay.init();
    });
} else {
    SaveDisplay.init();
}