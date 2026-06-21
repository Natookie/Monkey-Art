/**
 * SavedPalettesList - Standalone component for displaying and managing saved palettes
 * Enhanced with inline editing, color picker, and double-click delete
 * Uses event delegation for performance with large datasets
 */
class SavedPalettesList {
    constructor(options = {}) {
        this.id = options.id || `saved-palettes-list-${Math.random().toString(36).substring(2, 9)}`;
        this.palettes = [];
        this.filteredPalettes = [];
        this.sortAscending = typeof options.sortAscending === 'boolean' ? options.sortAscending : true;
        this.sortBy = options.sortBy || 'date';
        this.searchTerm = '';
        this.onPaletteSelect = options.onPaletteSelect || null;
        this.onPaletteDelete = options.onPaletteDelete || null;
        this.onPaletteRename = options.onPaletteRename || null;

        this.renderThrottle = null;
        this.maxDisplayPalettes = options.maxDisplayPalettes || 50;
        this.editableNames = options.editableNames !== false;
        this.showDate = options.showDate || false;
        this.maxSwatches = options.maxSwatches || 5;
        this.variant = options.variant || 'full';

        this.deleteConfirmState = new Map();

        this.createElements();
        this.setupEventListeners();
        this.setupDelegatedEvents();
    }

    createElements() {
        this.container = document.createElement('div');
        this.container.id = this.id;
        this.container.className = 'saved-palettes-list';

        this.toolbar = document.createElement('div');
        this.toolbar.className = 'palettes-toolbar';

        this.searchInput = document.createElement('input');
        this.searchInput.type = 'text';
        this.searchInput.className = 'palettes-search';
        this.searchInput.placeholder = 'Search palettes...';
        this.searchInput.setAttribute('aria-label', 'Search saved palettes');

        const leftGroup = document.createElement('div');
        leftGroup.className = 'palettes-toolbar-left';
        leftGroup.appendChild(this.searchInput);

        const rightGroup = document.createElement('div');
        rightGroup.className = 'palettes-toolbar-right';

        const sortTypeContainer = document.createElement('div');
        sortTypeContainer.className = 'palettes-sort-type-container';

        const sortOptions = [
            { value: 'date', icon: 'fa-clock', label: 'Sort by Date' },
            { value: 'count', icon: 'fa-layer-group', label: 'Sort by Color Count' },
            { value: 'name', icon: 'fa-font', label: 'Sort by Name' },
        ];

        sortOptions.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = `palettes-sort-type-btn ${this.sortBy === opt.value ? 'active' : ''}`;
            btn.setAttribute('data-sort', opt.value);
            btn.setAttribute('type', 'button');
            btn.innerHTML = `<i class="fas ${opt.icon}"></i>`;
            btn.title = opt.label;
            btn.setAttribute('aria-label', opt.label);
            sortTypeContainer.appendChild(btn);
        });

        const separator = document.createElement('div');
        separator.className = 'palettes-sort-separator';

        const dirContainer = document.createElement('div');
        dirContainer.className = 'palettes-sort-dir-container';

        const dirBtn = document.createElement('button');
        dirBtn.className = 'palettes-sort-dir-btn';
        dirBtn.setAttribute('type', 'button');
        dirBtn.innerHTML = this.sortAscending ? '<i class="fas fa-arrow-up"></i>' : '<i class="fas fa-arrow-down"></i>';
        dirBtn.title = this.sortAscending ? 'Ascending' : 'Descending';
        dirBtn.setAttribute('aria-label', this.sortAscending ? 'Ascending' : 'Descending');
        dirContainer.appendChild(dirBtn);

        rightGroup.appendChild(sortTypeContainer);
        rightGroup.appendChild(separator);
        rightGroup.appendChild(dirContainer);

        this.sortTypeContainer = sortTypeContainer;
        this.dirBtn = dirBtn;

        this.toolbar.appendChild(leftGroup);
        this.toolbar.appendChild(rightGroup);

        this.listContainer = document.createElement('div');
        this.listContainer.className = 'palettes-list-container';

        this.container.appendChild(this.toolbar);
        this.container.appendChild(this.listContainer);
    }

    setupEventListeners() {
        let searchTimeout;
        this.searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                this.searchTerm = e.target.value;
                this.filterAndRender();
            }, 300);
        });

        this.sortTypeContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.palettes-sort-type-btn');
            if (!btn) return;

            const sortBy = btn.dataset.sort;
            if (sortBy && sortBy !== this.sortBy) {
                this.sortBy = sortBy;
                this.updateSortTypeButtons();
                this.sort();
                this.filterAndRender();
                if (typeof StateManager !== 'undefined') {
                    StateManager.save('sortBy', this.sortBy);
                }
            }
        });

        this.dirBtn.addEventListener('click', () => {
            this.sortAscending = !this.sortAscending;
            this.updateDirButton();
            this.sort();
            this.filterAndRender();
            if (typeof StateManager !== 'undefined') {
                StateManager.save('sortAscending', this.sortAscending);
            }
        });
    }

    updateSortTypeButtons() {
        const btns = this.sortTypeContainer.querySelectorAll('.palettes-sort-type-btn');
        btns.forEach(btn => {
            if (btn.dataset.sort === this.sortBy) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    updateDirButton() {
        this.dirBtn.innerHTML = this.sortAscending ? '<i class="fas fa-arrow-up"></i>' : '<i class="fas fa-arrow-down"></i>';
        this.dirBtn.title = this.sortAscending ? 'Ascending' : 'Descending';
        this.dirBtn.setAttribute('aria-label', this.sortAscending ? 'Ascending' : 'Descending');
    }

    setupDelegatedEvents() {
        this.listContainer.addEventListener('click', (e) => {
            const target = e.target.closest('button');
            if (!target) return;

            const item = target.closest('.saved-palette-item');
            if (!item) return;

            const paletteId = item.dataset.paletteId;
            const palette = this.palettes.find(p => p.id === paletteId);
            if (!palette) return;

            if (target.classList.contains('btn-secondary') && target.textContent === 'Use') {
                e.stopPropagation();
                if (this.onPaletteSelect) {
                    this.onPaletteSelect(palette);
                }
                return;
            }

            if (target.classList.contains('saved-palette-edit-colors-btn')) {
                e.stopPropagation();
                this.toggleColorEditor(item, palette);
                return;
            }

            if (target.classList.contains('saved-palette-delete-btn')) {
                e.stopPropagation();
                this.handleDeleteClick(item, palette);
                return;
            }

            if (target.classList.contains('saved-palette-edit-btn')) {
                e.stopPropagation();
                this.startEditingName(item, palette);
                return;
            }

            if (target.classList.contains('color-edit-remove')) {
                e.stopPropagation();
                const row = target.closest('.color-edit-row');
                if (row) row.remove();
                return;
            }

            if (target.classList.contains('color-edit-add')) {
                e.stopPropagation();
                this.addColorRow(target.closest('.color-edit-container'));
                return;
            }
        });

        this.listContainer.addEventListener('click', (e) => {
            const picker = e.target.closest('.color-edit-picker');
            if (picker) {
                const hiddenInput = picker.parentElement.querySelector('input[type="color"]');
                if (hiddenInput) {
                    hiddenInput.click();
                }
            }
        });

        this.listContainer.addEventListener('click', (e) => {
            const nameSpan = e.target.closest('.saved-palette-name');
            if (nameSpan && nameSpan.getAttribute('contenteditable') !== 'true') {
                e.stopPropagation();
                const item = nameSpan.closest('.saved-palette-item');
                const paletteId = item?.dataset.paletteId;
                const palette = this.palettes.find(p => p.id === paletteId);
                if (palette) {
                    this.startEditingName(item, palette);
                }
            }
        });

        this.listContainer.addEventListener('input', (e) => {
            const hexInput = e.target.closest('.color-edit-input-hex');
            if (hexInput) {
                let hex = hexInput.value;
                if (!hex.startsWith('#')) hex = '#' + hex;
                if (/^#[0-9A-Fa-f]{6}$/i.test(hex)) {
                    const picker = hexInput.parentElement.querySelector('.color-edit-picker');
                    if (picker) {
                        picker.style.backgroundColor = hex;
                        const hiddenInput = hexInput.parentElement.querySelector('input[type="color"]');
                        if (hiddenInput) hiddenInput.value = hex;
                    }
                }
            }
        });

        this.listContainer.addEventListener('input', (e) => {
            const colorInput = e.target.closest('input[type="color"]');
            if (colorInput) {
                const newColor = colorInput.value;
                const picker = colorInput.parentElement.querySelector('.color-edit-picker');
                const hexInput = colorInput.parentElement.querySelector('.color-edit-input-hex');
                if (picker) picker.style.backgroundColor = newColor;
                if (hexInput) hexInput.value = newColor.toUpperCase();
            }
        });

        this.listContainer.addEventListener('blur', (e) => {
            const nameSpan = e.target.closest('.saved-palette-name[contenteditable="true"]');
            if (nameSpan) {
                const item = nameSpan.closest('.saved-palette-item');
                const paletteId = item?.dataset.paletteId;
                const palette = this.palettes.find(p => p.id === paletteId);
                if (palette) {
                    this.saveEditingName(item, palette, nameSpan);
                }
            }
        }, true);

        this.listContainer.addEventListener('keypress', (e) => {
            const nameSpan = e.target.closest('.saved-palette-name[contenteditable="true"]');
            if (nameSpan) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    nameSpan.blur();
                }
                if (e.key === 'Escape') {
                    const item = nameSpan.closest('.saved-palette-item');
                    const paletteId = item?.dataset.paletteId;
                    const palette = this.palettes.find(p => p.id === paletteId);
                    if (palette) {
                        nameSpan.textContent = palette.name || 'Untitled';
                        nameSpan.blur();
                    }
                }
            }
        });
    }

    loadFromStorage() {
        const loadData = () => {
            if (typeof StorageService !== 'undefined') {
                this.palettes = StorageService.getAllPalettes();
            } else {
                const saved = localStorage.getItem('monkeyart:palettes');
                this.palettes = saved ? JSON.parse(saved) : [];
            }
            this.sort();
            this.filterAndRender();
        };

        if (window.requestIdleCallback) {
            requestIdleCallback(loadData);
        } else {
            setTimeout(loadData, 50);
        }
    }

    setPalettes(palettes) {
        this.palettes = Array.isArray(palettes) ? [...palettes] : [];
        this.sort();
        this.filterAndRender();
    }

    getSortState() {
        return {
            sortBy: this.sortBy,
            sortAscending: this.sortAscending,
        };
    }

    filterAndRender() {
        if (this.renderThrottle) {
            cancelAnimationFrame(this.renderThrottle);
        }

        this.renderThrottle = requestAnimationFrame(() => {
            this.filter();
            this.render();
        });
    }

    filter() {
        if (!this.searchTerm) {
            this.filteredPalettes = [...this.palettes];
        } else {
            const term = this.searchTerm.toLowerCase();
            this.filteredPalettes = this.palettes.filter((p) =>
                (p.name || '').toLowerCase().includes(term)
            );
        }

        if (this.filteredPalettes.length > this.maxDisplayPalettes) {
            this.filteredPalettes = this.filteredPalettes.slice(0, this.maxDisplayPalettes);
            this.hasMorePalettes = true;
        } else {
            this.hasMorePalettes = false;
        }
    }

    sort() {
        this.palettes.sort((a, b) => {
            let comparison = 0;

            switch (this.sortBy) {
                case 'name':
                    comparison = (a.name || '').localeCompare(b.name || '');
                    break;
                case 'date':
                    const dateA = a.timestamp || 0;
                    const dateB = b.timestamp || 0;
                    comparison = dateA - dateB;
                    break;
                case 'count':
                    const countA = (a.colors || []).length;
                    const countB = (b.colors || []).length;
                    comparison = countA - countB;
                    break;
                default:
                    comparison = (a.name || '').localeCompare(b.name || '');
            }

            return this.sortAscending ? comparison : -comparison;
        });
    }

    render() {
        const fragment = document.createDocumentFragment();

        if (this.filteredPalettes.length === 0) {
            const emptyState = document.createElement('p');
            emptyState.className = 'empty-state';
            emptyState.textContent = this.searchTerm
                ? `No palettes found matching "${this.searchTerm}"`
                : 'No palettes saved yet';
            fragment.appendChild(emptyState);
        } else {
            const list = document.createElement('div');
            list.className = 'palettes-list';

            for (const palette of this.filteredPalettes) {
                const item = this.createPaletteItem(palette);
                list.appendChild(item);
            }

            fragment.appendChild(list);

            if (this.hasMorePalettes) {
                const moreMsg = document.createElement('p');
                moreMsg.className = 'more-palettes-message';
                moreMsg.textContent = `Showing first ${this.maxDisplayPalettes} palettes. Use search to find specific palettes.`;
                fragment.appendChild(moreMsg);
            }
        }

        this.listContainer.innerHTML = '';
        this.listContainer.appendChild(fragment);

        this.updateSearchResults();
    }

    truncateText(text, maxLength = 55) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    startEditingName(item, palette) {
        const nameSpan = item.querySelector('.saved-palette-name');
        if (!nameSpan || nameSpan.getAttribute('contenteditable') === 'true') return;

        nameSpan.setAttribute('contenteditable', 'true');
        nameSpan.focus();

        const range = document.createRange();
        const selection = window.getSelection();
        range.selectNodeContents(nameSpan);
        selection.removeAllRanges();
        selection.addRange(range);

        const editBtn = item.querySelector('.saved-palette-edit-btn');
        if (editBtn) editBtn.style.color = '#FFD700';
    }

    saveEditingName(item, palette, nameSpan) {
        if (nameSpan.getAttribute('contenteditable') !== 'true') return;

        let newName = nameSpan.textContent.trim();
        if (newName.length === 0) newName = 'Untitled';

        if (newName !== palette.name) {
            palette.name = newName;
            nameSpan.textContent = this.truncateText(newName);
            nameSpan.title = newName;

            if (this.onPaletteRename) {
                this.onPaletteRename(palette);
            } else if (typeof StorageService !== 'undefined') {
                StorageService.updatePalette(palette.id, { name: newName });
                if (typeof Toast !== 'undefined') {
                    Toast.success('Name updated!', 1500);
                }
            }
        } else {
            nameSpan.textContent = this.truncateText(palette.name);
        }

        nameSpan.setAttribute('contenteditable', 'false');
        const editBtn = item.querySelector('.saved-palette-edit-btn');
        if (editBtn) editBtn.style.color = '';
    }

    toggleColorEditor(item, palette) {
        const editColorsBtn = item.querySelector('.saved-palette-edit-colors-btn');
        const existingEditor = item.querySelector('.color-edit-container');

        if (existingEditor) {
            this.saveColorChanges(item, palette);
            return;
        }

        editColorsBtn.innerHTML = '<i class="fas fa-check"></i>';
        editColorsBtn.title = 'Save colors';

        const colorsDiv = item.querySelector('.saved-palette-colors');
        const container = document.createElement('div');
        container.className = 'color-edit-container';

        palette.colors.forEach((color) => {
            const row = this.createColorRow(color);
            container.appendChild(row);
        });

        const addBtn = document.createElement('button');
        addBtn.className = 'color-edit-add';
        addBtn.setAttribute('type', 'button');
        addBtn.innerHTML = '<i class="fas fa-plus"></i> Add Color';
        container.appendChild(addBtn);

        colorsDiv.parentNode.insertBefore(container, colorsDiv.nextSibling);
    }

    createColorRow(color) {
        const row = document.createElement('div');
        row.className = 'color-edit-row';

        const swatch = document.createElement('div');
        swatch.className = 'color-edit-picker';
        swatch.style.backgroundColor = color;

        const hiddenInput = document.createElement('input');
        hiddenInput.type = 'color';
        hiddenInput.value = color;
        hiddenInput.style.display = 'none';

        const hexInput = document.createElement('input');
        hexInput.type = 'text';
        hexInput.value = color.toUpperCase();
        hexInput.className = 'color-edit-input-hex';

        const removeBtn = document.createElement('button');
        removeBtn.innerHTML = '<i class="fas fa-trash"></i>';
        removeBtn.className = 'color-edit-remove';
        removeBtn.setAttribute('type', 'button');

        row.appendChild(swatch);
        row.appendChild(hiddenInput);
        row.appendChild(hexInput);
        row.appendChild(removeBtn);

        return row;
    }

    addColorRow(container) {
        const row = this.createColorRow('#FF0000');
        const addBtn = container.querySelector('.color-edit-add');
        container.insertBefore(row, addBtn);
    }

    saveColorChanges(item, palette) {
        const editColorsBtn = item.querySelector('.saved-palette-edit-colors-btn');
        const container = item.querySelector('.color-edit-container');

        if (!container) return;

        const newColors = [];
        const hexInputs = container.querySelectorAll('.color-edit-input-hex');
        hexInputs.forEach((input) => {
            if (input.value) newColors.push(input.value);
        });

        if (newColors.length > 0 && JSON.stringify(newColors) !== JSON.stringify(palette.colors)) {
            palette.colors = newColors;

            if (this.onPaletteRename) {
                this.onPaletteRename(palette);
            } else if (typeof StorageService !== 'undefined') {
                StorageService.updatePalette(palette.id, { colors: newColors });
            } else {
                const saved = localStorage.getItem('monkeyart:palettes');
                const palettes = saved ? JSON.parse(saved) : [];
                const index = palettes.findIndex((p) => p.id === palette.id);
                if (index !== -1) {
                    palettes[index].colors = newColors;
                    localStorage.setItem('monkeyart:palettes', JSON.stringify(palettes));
                }
            }

            if (typeof Toast !== 'undefined') {
                Toast.success('Colors updated!', 1500);
            }

            const colorsDiv = item.querySelector('.saved-palette-colors');
            this.renderPaletteColors(colorsDiv, palette);
        }

        container.remove();
        editColorsBtn.innerHTML = '<i class="fas fa-edit"></i>';
        editColorsBtn.title = 'Edit colors';
    }

    handleDeleteClick(item, palette) {
        const deleteBtn = item.querySelector('.saved-palette-delete-btn');

        if (deleteBtn.classList.contains('confirm-mode')) {
            const timeout = this.deleteConfirmState.get(palette.id);
            if (timeout) {
                clearTimeout(timeout);
                this.deleteConfirmState.delete(palette.id);
            }

            item.style.backgroundColor = 'var(--error-light, #3a1a1a)';
            item.style.borderColor = 'var(--error, #f87171)';

            setTimeout(() => {
                if (this.onPaletteDelete) {
                    this.onPaletteDelete(palette);
                } else if (typeof StorageService !== 'undefined') {
                    StorageService.deletePalette(palette.id);
                } else {
                    const saved = localStorage.getItem('monkeyart:palettes');
                    const palettes = saved ? JSON.parse(saved) : [];
                    const filtered = palettes.filter((p) => p.id !== palette.id);
                    localStorage.setItem('monkeyart:palettes', JSON.stringify(filtered));
                }
                this.loadFromStorage();
                if (typeof Toast !== 'undefined') {
                    Toast.success('Palette deleted', 1500);
                }
                document.dispatchEvent(new Event('paletteDeleted'));
            }, 150);
            return;
        }

        deleteBtn.classList.add('confirm-mode');
        deleteBtn.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
        deleteBtn.title = 'Click again to confirm delete';

        let confirmText = deleteBtn.querySelector('.delete-confirm-text');
        if (!confirmText) {
            confirmText = document.createElement('span');
            confirmText.className = 'delete-confirm-text';
            confirmText.textContent = 'Click again';
            deleteBtn.appendChild(confirmText);
        }

        const timeout = setTimeout(() => {
            if (deleteBtn.classList.contains('confirm-mode')) {
                deleteBtn.classList.remove('confirm-mode');
                deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
                deleteBtn.title = 'Delete palette';
                const text = deleteBtn.querySelector('.delete-confirm-text');
                if (text) text.remove();
                this.deleteConfirmState.delete(palette.id);
            }
        }, 3000);

        this.deleteConfirmState.set(palette.id, timeout);
    }

    createPaletteItem(palette) {
        const item = document.createElement('div');
        item.className = 'saved-palette-item';
        item.id = `palette-${palette.id}`;
        item.setAttribute('data-palette-id', palette.id);

        const header = document.createElement('div');
        header.className = 'saved-palette-header';

        const nameContainer = document.createElement('div');
        nameContainer.className = 'saved-palette-name-container';

        const editBtn = document.createElement('button');
        editBtn.className = 'saved-palette-edit-btn';
        editBtn.setAttribute('type', 'button');
        editBtn.innerHTML = '<i class="fas fa-pencil-alt"></i>';
        editBtn.title = 'Edit palette name';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'saved-palette-name';
        nameSpan.textContent = this.truncateText(palette.name || 'Untitled');
        nameSpan.title = palette.name || 'Untitled';
        nameSpan.setAttribute('contenteditable', 'false');

        nameContainer.appendChild(editBtn);
        nameContainer.appendChild(nameSpan);

        const headerRight = document.createElement('div');
        headerRight.className = 'saved-palette-header-right';

        if (this.showDate && palette.timestamp) {
            const dateSpan = document.createElement('span');
            dateSpan.className = 'saved-palette-date';
            dateSpan.textContent = new Date(palette.timestamp).toLocaleDateString();
            headerRight.appendChild(dateSpan);
        }

        const countBadge = document.createElement('span');
        countBadge.className = 'saved-palette-count-badge';
        const colorCount = (palette.colors || []).length;
        countBadge.textContent = `${colorCount} color${colorCount !== 1 ? 's' : ''}`;
        headerRight.appendChild(countBadge);

        const editColorsBtn = document.createElement('button');
        editColorsBtn.className = 'saved-palette-edit-colors-btn';
        editColorsBtn.setAttribute('type', 'button');
        editColorsBtn.innerHTML = '<i class="fas fa-edit"></i>';
        editColorsBtn.title = 'Edit colors';
        headerRight.appendChild(editColorsBtn);

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'saved-palette-delete-btn';
        deleteBtn.setAttribute('type', 'button');
        deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
        deleteBtn.title = 'Delete palette';
        headerRight.appendChild(deleteBtn);

        header.appendChild(nameContainer);
        header.appendChild(headerRight);
        item.appendChild(header);

        const colorsDiv = document.createElement('div');
        colorsDiv.className = 'saved-palette-colors';
        this.renderPaletteColors(colorsDiv, palette);
        item.appendChild(colorsDiv);

        const footer = document.createElement('div');
        footer.className = 'palette-item-footer';

        const useBtn = document.createElement('button');
        useBtn.className = 'btn-secondary';
        useBtn.setAttribute('type', 'button');
        useBtn.textContent = 'Use';
        footer.appendChild(useBtn);

        item.appendChild(footer);

        return item;
    }

    renderPaletteColors(container, palette) {
        container.innerHTML = '';

        palette.colors.forEach((color) => {
            const swatch = document.createElement('div');
            swatch.className = 'saved-palette-swatch';
            swatch.style.backgroundColor = color;
            swatch.title = color;

            swatch.addEventListener('mouseenter', () => {
                swatch.style.transform = 'scale(1.05)';
                swatch.style.borderColor = 'var(--accent-primary)';
            });

            swatch.addEventListener('mouseleave', () => {
                swatch.style.transform = 'scale(1)';
                swatch.style.borderColor = 'var(--border-color)';
            });

            swatch.addEventListener('click', async (e) => {
                e.stopPropagation();
                try {
                    if (typeof ClipboardService !== 'undefined') {
                        await ClipboardService.copyToClipboard(color, { feedback: true });
                    } else {
                        await navigator.clipboard.writeText(color);
                        if (typeof Toast !== 'undefined') {
                            Toast.success(`${color.toUpperCase()} copied!`, 1000);
                        }
                    }
                } catch (error) {
                    console.error('Copy failed:', error);
                }
            });

            container.appendChild(swatch);
        });
    }

    updateSearchResults() {
        if (this.searchInput) {
            const resultText = `${this.filteredPalettes.length} palette${this.filteredPalettes.length !== 1 ? 's' : ''} found`;
            this.searchInput.setAttribute('aria-label', resultText);
        }
    }

    getElement() {
        return this.container;
    }

    refresh() {
        this.loadFromStorage();
    }

    destroy() {
        if (this.renderThrottle) {
            cancelAnimationFrame(this.renderThrottle);
        }
        for (const [id, timeout] of this.deleteConfirmState) {
            clearTimeout(timeout);
        }
        this.deleteConfirmState.clear();
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
    }
}

if (typeof window !== 'undefined') {
    window.SavedPalettesList = SavedPalettesList;
}