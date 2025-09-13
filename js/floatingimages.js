// Floating Images functionality for browser extension
// Based on the sticky notes implementation

var helpers = {
    uuid_v4: function() {
        var e = function() {
            return (65536 * (1 + Math.random()) | 0).toString(16).substring(1);
        };
        return e() + e() + "-" + e() + "-" + e() + "-" + e() + "-" + e() + e() + e();
    },
    vwTOpx: function(e) {
        var t = window,
            n = document,
            o = n.documentElement,
            i = n.getElementsByTagName("body")[0],
            s = t.innerWidth || o.clientWidth || i.clientWidth;
        return t.innerHeight || o.clientHeight || i.clientHeight, s * e / 100;
    },
    vhTOpx: function(e) {
        var t = window,
            n = document,
            o = n.documentElement,
            i = n.getElementsByTagName("body")[0];
        return t.innerWidth || o.clientWidth || i.clientWidth, (t.innerHeight || o.clientHeight || i.clientHeight) * e / 100;
    },
    pxTOvw: function(e) {
        var t = window,
            n = document,
            o = n.documentElement,
            i = n.getElementsByTagName("body")[0],
            s = t.innerWidth || o.clientWidth || i.clientWidth;
        return t.innerHeight || o.clientHeight || i.clientHeight, 100 * e / s;
    },
    pxTOvh: function(e) {
        var t = window,
            n = document,
            o = n.documentElement,
            i = n.getElementsByTagName("body")[0];
        return t.innerWidth || o.clientWidth || i.clientWidth, 100 * e / (t.innerHeight || o.clientHeight || i.clientHeight);
    }
};

// Global variables
window.lastFloatingImage = null;
window.storedFloatingImages = [];
var imageContainer = null;
var floatingImageButtonWrapper = null;
var floatingImageButton = null;
var footer = null;

// Updated drag function that disables CSS transitions during drag
function dragElement(element, handle, callback) {
    var pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    
    function dragMouseDown(e) {
        e = e || window.event;
        pos3 = e.clientX;
        pos4 = e.clientY;
        
        // Add dragging class to disable transitions
        element.classList.add('dragging');
        
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }
    
    function elementDrag(e) {
        e = e || window.event;
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        element.style.top = helpers.pxTOvh(element.offsetTop - pos2) + "vh";
        element.style.left = helpers.pxTOvw(element.offsetLeft - pos1) + "vw";
    }
    
    function closeDragElement() {
        // Remove dragging class to re-enable transitions
        element.classList.remove('dragging');
        
        if (element.offsetTop < 80) {
            element.style.top = helpers.pxTOvh(80) + "vh";
        }
        if (window.innerHeight - element.offsetTop < 30) {
            element.style.top = helpers.pxTOvh(window.innerHeight - 80) + "vh";
        }
        if (element.offsetLeft + element.offsetWidth < 30) {
            element.style.left = helpers.pxTOvw(-100) + "vw";
        }
        if (window.innerWidth - element.offsetLeft < 30) {
            element.style.left = helpers.pxTOvw(window.innerWidth - 100) + "vw";
        }
        
        if (callback) callback(element);
        document.onmouseup = null;
        document.onmousemove = null;
    }
    
    if (handle) {
        handle.onmousedown = dragMouseDown;
    } else {
        element.onmousedown = dragMouseDown;
    }
}

// Resize functionality
function resizeElement(element, handle, callback) {
    handle.addEventListener("mousedown", function(e) {
        window.addEventListener("mousemove", resize, false);
        window.addEventListener("mouseup", stopResize, false);
        
        var className = e.target.className;
        if (className.indexOf("m-b") > -1) {
            resizeDirection = "v";
        }
        if (className.indexOf("m-r") > -1) {
            resizeDirection = "h";
        }
        if (className.indexOf("m-b-r") > -1) {
            resizeDirection = "";
        }
    }, false);
    
    var resizeDirection = null;
    
    function resize(e) {
        if (resizeDirection === "h") {
            element.style.width = (e.clientX - element.offsetLeft) + "px";
        } else {
            if (resizeDirection === "v" || resizeDirection === "") {
                element.style.width = (e.clientX - element.offsetLeft) + "px";
            }
            element.style.height = (e.clientY - element.offsetTop) + "px";
        }
    }
    
    function stopResize(e) {
        if (callback) callback(element);
        window.removeEventListener("mousemove", resize, false);
        window.removeEventListener("mouseup", stopResize, false);
    }
}

// FloatingImage constructor
var FloatingImage = function(config, isNew) {
    this.id = helpers.uuid_v4();
    this.imageUrl = null;
    this.top = helpers.pxTOvh(100);
    this.left = helpers.pxTOvw(50);
    this.width = 200;
    this.height = 150;
    this.rotation = 0;
    this.opacity = 1;
    
    // Apply config if provided
    if (config && typeof config === "object") {
        if (config.id) this.id = config.id;
        if (config.imageUrl) this.imageUrl = config.imageUrl;
        if (config.top) this.top = config.top;
        if (config.left) this.left = config.left;
        if (config.width) this.width = config.width;
        if (config.height) this.height = config.height;
        if (config.rotation) this.rotation = config.rotation;
        if (config.opacity) this.opacity = config.opacity;
    }
    
    var self = this;
    
    // Create title bar
    var titleBar = document.createElement("div");
    titleBar.className = "floating-image-title-bar";
    titleBar.style.height = "28px";
    titleBar.style.backgroundColor = "#4a90e2";
    titleBar.addEventListener("click", function(e) {
        e.stopPropagation();
    });
    
    // Add button
    var addButton = document.createElement("button");
    addButton.className = "floating-image-btn";
    addButton.innerHTML = "&#10010;";
    addButton.style.display = (config && config.upset) ? "" : "none";
    addButton.setAttribute("title", "Add new floating image");
    addButton.addEventListener("click", function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        if (window.storedFloatingImages.length >= 20) {
            alert("Too many floating images have been created.\nPlease delete some images to resume.");
            return;
        }
        
        var newTop = 0, newLeft = 0;
        if (window.lastFloatingImage) {
            newTop = helpers.pxTOvh(window.lastFloatingImage.offsetTop + 30);
            newLeft = helpers.pxTOvw(window.lastFloatingImage.offsetLeft + 30);
        }
        
        if (newTop < helpers.pxTOvh(80)) {
            newTop = helpers.pxTOvh(80);
        }
        if (helpers.pxTOvh(window.innerHeight) - newTop < helpers.pxTOvh(160)) {
            newTop = helpers.pxTOvh(80);
        }
        if (newLeft + helpers.pxTOvw(floatingImageElement.offsetWidth) < helpers.pxTOvw(30)) {
            newLeft = helpers.pxTOvw(-100);
        }
        if (newLeft + helpers.pxTOvw(floatingImageElement.offsetWidth) > helpers.pxTOvw(window.innerWidth)) {
            newLeft = helpers.pxTOvw(window.lastFloatingImage.offsetLeft + window.lastFloatingImage.offsetWidth + 30 - window.innerWidth);
        }
        
        var newImage = new FloatingImage({
            top: newTop,
            left: newLeft
        }, true);
        
        if (self.onAddButtonClick) {
            self.onAddButtonClick(newImage);
        }
    });
    addButton.addEventListener("mousedown", function(e) {
        e.stopPropagation();
        e.preventDefault();
    });
    
    // Close button
    var closeButton = document.createElement("button");
    closeButton.className = "floating-image-btn";
    closeButton.innerHTML = "&#10005;";
    closeButton.style.display = (config && config.upset) ? "" : "none";
    closeButton.style.float = "right";
    closeButton.setAttribute("data-id", self.id);
    closeButton.setAttribute("title", "Close");
    closeButton.addEventListener("click", function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        var index = window.storedFloatingImages.findIndex(function(img) {
            return img.id === e.target.dataset.id;
        });
        
        if (index > -1) {
            var imageData = window.storedFloatingImages[index];
            window.storedFloatingImages.splice(index, 1);
            window.lastFloatingImage = null;
            
            if (window.storedFloatingImages.length === 0 && floatingImageButton) {
                floatingImageButton.innerHTML = "+ New Image";
            }
            
            self.remove();
            if (self.onRemoved) {
                self.onRemoved(imageData);
            }
        }
    });
    closeButton.addEventListener("mousedown", function(e) {
        e.preventDefault();
        e.stopPropagation();
    });
    
    titleBar.appendChild(addButton);
    titleBar.appendChild(closeButton);
    this.titleBar = titleBar;
    
    // Create main floating image element
    var floatingImageElement = document.createElement("div");
    floatingImageElement.className = "floating-image";
    floatingImageElement.setAttribute("data-id", this.id);
    floatingImageElement.setAttribute("tabindex", 0);
    floatingImageElement.style.top = this.top + "vh";
    floatingImageElement.style.left = this.left + "vw";
    floatingImageElement.style.width = this.width + "px";
    floatingImageElement.style.height = this.height + "px";
    floatingImageElement.style.opacity = this.opacity;
    floatingImageElement.style.transform = "rotate(" + this.rotation + "deg)";
    
    // Create image element
    var imgElement = document.createElement("img");
    imgElement.className = "floating-image-content";
    imgElement.style.width = "100%";
    imgElement.style.height = "100%";
    imgElement.style.objectFit = "contain";
    imgElement.style.borderRadius = "4px";
    
    if (this.imageUrl) {
        imgElement.src = this.imageUrl;
    } else {
        // Default placeholder or prompt for image
        imgElement.src = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkNsaWNrIHRvIGFkZCBpbWFnZTwvdGV4dD48L3N2Zz4=";
        imgElement.style.cursor = "pointer";
        imgElement.addEventListener("click", function() {
            self.promptForImage();
        });
    }
    
    // Show/hide buttons
    function showButtons() {
        addButton.style.display = "initial";
        closeButton.style.display = "initial";
    }
    
    function hideButtons() {
        addButton.style.display = "none";
        closeButton.style.display = "none";
    }
    
    // Event listeners
    floatingImageElement.addEventListener("focus", function() {
        floatingImageElement.style.zIndex = 100;
        showButtons();
    });
    
    floatingImageElement.addEventListener("blur", function() {
        floatingImageElement.style.zIndex = 20;
        hideButtons();
    });
    
    floatingImageElement.addEventListener("mouseover", function() {
        showButtons();
        this.classList.add("active");
    });
    
    floatingImageElement.addEventListener("mouseleave", function() {
        if (document.activeElement !== floatingImageElement) {
            hideButtons();
        }
    });
    
    // Context menu for image options
    floatingImageElement.addEventListener("contextmenu", function(e) {
        e.preventDefault();
        
        if (self.contextMenu) {
            self.contextMenu.parentNode.removeChild(self.contextMenu);
            self.contextMenu = null;
        }
        
        var contextMenu = document.createElement("div");
        contextMenu.className = "floating-image-context-menu";
        
        // Add image option
        var addImageOption = document.createElement("div");
        addImageOption.className = "context-menu-item";
        addImageOption.textContent = "Upload New Image";
        addImageOption.addEventListener("click", function() {
            self.promptForImage();
            contextMenu.parentNode.removeChild(contextMenu);
            self.contextMenu = null;
        });
        contextMenu.appendChild(addImageOption);
        
        // Rotate options
        var rotateLeftOption = document.createElement("div");
        rotateLeftOption.className = "context-menu-item";
        rotateLeftOption.textContent = "Rotate Left";
        rotateLeftOption.addEventListener("click", function() {
            self.rotation -= 90;
            floatingImageElement.style.transform = "rotate(" + self.rotation + "deg)";
            self.updateStoredData();
            contextMenu.parentNode.removeChild(contextMenu);
            self.contextMenu = null;
        });
        contextMenu.appendChild(rotateLeftOption);
        
        var rotateRightOption = document.createElement("div");
        rotateRightOption.className = "context-menu-item";
        rotateRightOption.textContent = "Rotate Right";
        rotateRightOption.addEventListener("click", function() {
            self.rotation += 90;
            floatingImageElement.style.transform = "rotate(" + self.rotation + "deg)";
            self.updateStoredData();
            contextMenu.parentNode.removeChild(contextMenu);
            self.contextMenu = null;
        });
        contextMenu.appendChild(rotateRightOption);
        
        // Opacity slider
        var opacityOption = document.createElement("div");
        opacityOption.className = "context-menu-item";
        opacityOption.innerHTML = "Opacity: <input type='range' min='0.1' max='1' step='0.1' value='" + self.opacity + "' style='width: 60px;'>";
        var opacitySlider = opacityOption.querySelector("input");
        opacitySlider.addEventListener("input", function() {
            self.opacity = parseFloat(this.value);
            floatingImageElement.style.opacity = self.opacity;
            self.updateStoredData();
        });
        contextMenu.appendChild(opacityOption);
        
        document.body.appendChild(contextMenu);
        
        var menuY = e.clientY;
        var menuX = e.clientX;
        
        if (e.clientY + contextMenu.offsetHeight > window.innerHeight) {
            menuY = e.clientY - contextMenu.offsetHeight;
        }
        if (e.clientX + contextMenu.offsetWidth > window.innerWidth) {
            menuX = e.clientX - contextMenu.offsetWidth;
        }
        
        contextMenu.style.top = menuY + "px";
        contextMenu.style.left = menuX + "px";
        
        self.contextMenu = contextMenu;
        
        window.addEventListener("click", function(e) {
            if (self.contextMenu) {
                self.contextMenu.parentNode.removeChild(self.contextMenu);
                self.contextMenu = null;
            }
        }, false);
        
        window.addEventListener("keydown", function(e) {
            if ((event.which || event.keyCode) === 27) {
                e.preventDefault();
                if (self.contextMenu) {
                    self.contextMenu.parentNode.removeChild(self.contextMenu);
                    self.contextMenu = null;
                }
            }
        }, false);
    });
    
    // Create inner container
    var innerContainer = document.createElement("div");
    innerContainer.className = "floating-image-inner";
    innerContainer.appendChild(this.titleBar);
    innerContainer.appendChild(imgElement);
    floatingImageElement.appendChild(innerContainer);
    
    // Add resize handles
    var resizeHandleBottom = document.createElement("div");
    resizeHandleBottom.className = "m-p-r m-b";
    var resizeHandleRight = document.createElement("div");
    resizeHandleRight.className = "m-p-r m-r";
    var resizeHandleCorner = document.createElement("div");
    resizeHandleCorner.className = "m-p-r m-b-r";
    
    floatingImageElement.appendChild(resizeHandleBottom);
    floatingImageElement.appendChild(resizeHandleRight);
    floatingImageElement.appendChild(resizeHandleCorner);
    
    // Add to container
    imageContainer.appendChild(floatingImageElement);
    
    // Setup drag and resize
    dragElement(floatingImageElement, this.titleBar, onDragEnd);
    resizeElement(floatingImageElement, resizeHandleBottom, onResizeEnd);
    resizeElement(floatingImageElement, resizeHandleRight, onResizeEnd);
    resizeElement(floatingImageElement, resizeHandleCorner, onResizeEnd);
    
    this.imageElement = imgElement;
    this.floatingImageElement = floatingImageElement;
    window.lastFloatingImage = floatingImageElement;
    
    // Create data object for storage
    var imageData = {
        id: this.id,
        top: helpers.pxTOvh(this.floatingImageElement.offsetTop),
        left: helpers.pxTOvw(this.floatingImageElement.offsetLeft),
        width: this.floatingImageElement.clientWidth,
        height: this.floatingImageElement.clientHeight,
        imageUrl: this.imageUrl,
        rotation: this.rotation,
        opacity: this.opacity
    };
    
    this.imageToSave = imageData;
    
    function onDragEnd(element) {
        var storedImage = window.storedFloatingImages.find(function(img) {
            return img.id === element.dataset.id;
        });
        if (storedImage) {
            // Convert pixel position back to viewport units for storage
            storedImage.top = helpers.pxTOvh(element.offsetTop);
            storedImage.left = helpers.pxTOvw(element.offsetLeft);
            storedImage.width = element.offsetWidth;
            storedImage.height = element.offsetHeight;
            syncFloatingImage(0, storedImage);
        }
    }
    
    function onResizeEnd(element) {
        var storedImage = window.storedFloatingImages.find(function(img) {
            return img.id === element.dataset.id;
        });
        if (storedImage) {
            storedImage.top = helpers.pxTOvh(element.offsetTop);
            storedImage.left = helpers.pxTOvw(element.offsetLeft);
            storedImage.width = element.offsetWidth;
            storedImage.height = element.offsetHeight;
            syncFloatingImage(0, storedImage);
        }
    }
    
    // Methods
    this.promptForImage = function() {
        // Create file input for image upload
        var fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.style.display = "none";
        
        fileInput.addEventListener("change", function(e) {
            var file = e.target.files[0];
            if (file) {
                // Check if file is an image
                if (file.type.startsWith('image/')) {
                    // Create FileReader to convert file to data URL
                    var reader = new FileReader();
                    reader.onload = function(e) {
                        self.imageUrl = e.target.result;
                        self.imageElement.src = self.imageUrl;
                        self.imageElement.style.cursor = "default";
                        self.imageElement.removeEventListener("click", self.promptForImage);
                        self.updateStoredData();
                    };
                    reader.readAsDataURL(file);
                } else {
                    alert("Please select a valid image file.");
                }
            }
            // Remove the input element
            document.body.removeChild(fileInput);
        });
        
        // Add to body and trigger click
        document.body.appendChild(fileInput);
        fileInput.click();
    };
    
    this.updateStoredData = function() {
        var index = window.storedFloatingImages.findIndex(function(img) {
            return img.id === self.id;
        });
        if (index > -1) {
            var storedImage = window.storedFloatingImages[index];
            storedImage.top = helpers.pxTOvh(self.floatingImageElement.offsetTop);
            storedImage.left = helpers.pxTOvw(self.floatingImageElement.offsetLeft);
            storedImage.width = self.floatingImageElement.offsetWidth;
            storedImage.height = self.floatingImageElement.offsetHeight;
            storedImage.imageUrl = self.imageUrl;
            storedImage.rotation = self.rotation;
            storedImage.opacity = self.opacity;
            syncFloatingImage(0, storedImage);
        }
    };
    
    // Event handlers
    this.onAddButtonClick = function(newImage) {
        syncFloatingImage(1, newImage.imageToSave);
    };
    
    this.onRemoved = function(imageData) {
        syncFloatingImage(-1, imageData);
    };
    
    // If this is a new image, add to storage
    if (isNew) {
        this.imageElement.focus();
        window.storedFloatingImages.push(imageData);
        chrome.storage.local.set({floatingImages: JSON.stringify(window.storedFloatingImages)});
    }
};

// Sync floating image data
function syncFloatingImage(type, data, options) {
    chrome.runtime.sendMessage({
        floatingImageChange: {
            type: type,
            data: data,
            options: options
        }
    }, function(response) {});
    chrome.storage.local.set({floatingImages: JSON.stringify(window.storedFloatingImages)});
}

// Remove all floating images
function removeAllFloatingImages() {
    chrome.storage.local.set({floatingImages: "[]"});
    imageContainer.innerHTML = "";
    window.storedFloatingImages = [];
    window.lastFloatingImage = null;
    updateButtonText();
}

// Add floating image sync
function addFloatingImageSync(imageData) {
    if (imageData && typeof imageData === "object") {
        new FloatingImage(imageData);
        floatingImageButton.innerHTML = "&#128465; Clear Images";
    }
}

// Remove floating image sync
function removeFloatingImageSync(imageData) {
    if (imageData && typeof imageData === "object") {
        var index = window.storedFloatingImages.findIndex(function(img) {
            return img.id === imageData.id;
        });
        if (index > -1) {
            window.storedFloatingImages.splice(index, 1);
            window.lastFloatingImage = null;
            updateButtonText();
        }
        
        var element = document.querySelector('.floating-image[data-id="' + imageData.id + '"]');
        if (element) {
            element.parentNode.removeChild(element);
        }
    }
}

// Update floating image sync
function updateFloatingImageSync(imageData) {
    if (imageData && typeof imageData === "object") {
        var element = document.querySelector('.floating-image[data-id="' + imageData.id + '"]');
        if (element) {
            element.style.top = imageData.top + "vh";
            element.style.left = imageData.left + "vw";
            element.style.width = imageData.width + "px";
            element.style.height = imageData.height + "px";
            element.style.opacity = imageData.opacity;
            element.style.transform = "rotate(" + imageData.rotation + "deg)";
            
            var imgElement = element.querySelector(".floating-image-content");
            if (imgElement && imageData.imageUrl) {
                imgElement.src = imageData.imageUrl;
            }
        }
    }
}

// Enable/disable floating images
function enableFloatingImages(enabled, isReload) {
    if (enabled) {
        loadFloatingImages();
    } else {
        if (imageContainer && imageContainer.parentNode) {
            imageContainer.parentNode.removeChild(imageContainer);
        }
        if (floatingImageButtonWrapper && footer) {
            footer.removeChild(floatingImageButtonWrapper);
        }
        floatingImageButtonWrapper = null;
    }
}

// Message handler
function messageHandle() {
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
        if (request.updateFloatingImage) {
            switch (request.updateFloatingImage.floatingImageChange.type) {
                case -2:
                    removeAllFloatingImages();
                    break;
                case -1:
                    removeFloatingImageSync(request.updateFloatingImage.floatingImageChange.data);
                    break;
                case 0:
                    updateFloatingImageSync(request.updateFloatingImage.floatingImageChange.data);
                    break;
                case 1:
                    addFloatingImageSync(request.updateFloatingImage.floatingImageChange.data);
                    break;
                case 2:
                    enableFloatingImages(request.updateFloatingImage.floatingImageChange.data.enabled, true);
                    break;
            }
            
            try {
                chrome.storage.local.get(["floatingImages"], function(result) {
                    window.storedFloatingImages = JSON.parse(result.floatingImages);
                });
            } catch (e) {
                if (window.debug) console.log(e.message);
            }
        } else if (request.restoreFloatingImage) {
            window.location.reload();
        }
    });
}

// Load floating images
function loadFloatingImages() {
    console.log("Loading floating images functionality");
    createFloatingImageMenuButton();
    
    if (!(imageContainer = document.getElementById("floating-image-container"))) {
        imageContainer = document.createElement("div");
        imageContainer.id = "floating-image-container";
        document.getElementById("background").appendChild(imageContainer);
        console.log("Created floating image container");
    }
    
    // Add drag and drop functionality to the background
    setupDragAndDrop();
    
    if (window.storedFloatingImages.length) {
        console.log("Loading", window.storedFloatingImages.length, "stored floating images");
        window.storedFloatingImages.forEach(function(imageData) {
            new FloatingImage(imageData);
        });
    }
}

// Setup drag and drop functionality
function setupDragAndDrop() {
    var background = document.getElementById("background");
    
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        background.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });
    
    // Highlight drop area when item is dragged over it
    ['dragenter', 'dragover'].forEach(eventName => {
        background.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        background.addEventListener(eventName, unhighlight, false);
    });
    
    // Handle dropped files
    background.addEventListener('drop', handleDrop, false);
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    function highlight(e) {
        background.style.backgroundColor = 'rgba(74, 144, 226, 0.1)';
        background.style.border = '2px dashed #4a90e2';
    }
    
    function unhighlight(e) {
        background.style.backgroundColor = '';
        background.style.border = '';
    }
    
    function handleDrop(e) {
        var dt = e.dataTransfer;
        var files = dt.files;
        
        handleFiles(files);
    }
    
    function handleFiles(files) {
        [...files].forEach(uploadFile);
    }
    
    function uploadFile(file) {
        if (file.type.startsWith('image/')) {
            var reader = new FileReader();
            reader.onload = function(e) {
                // Create new floating image with dropped file
                var newImage = new FloatingImage({
                    imageUrl: e.target.result,
                    top: helpers.pxTOvh(Math.random() * 200 + 100),
                    left: helpers.pxTOvw(Math.random() * 300 + 100)
                }, true);
                
                updateButtonText();
            };
            reader.readAsDataURL(file);
        }
    }
}

    // Create menu button
function createFloatingImageMenuButton() {
    // Find the existing button in HTML instead of creating a new one
    floatingImageButton = document.querySelector(".new-floating-image-button");
    console.log("Found floating image button:", floatingImageButton);
    
    if (floatingImageButton) {
        // Update button text based on current state
        updateButtonText();
        
        floatingImageButton.addEventListener("click", function(e) {
            e.preventDefault();
            console.log("Floating image button clicked, stored images:", window.storedFloatingImages.length);
            
            if (window.storedFloatingImages.length > 0) {
                swal({
                    title: "",
                    text: "Do you want to remove all floating images?",
                    type: "warning",
                    html: false,
                    animation: false,
                    showConfirmButton: true,
                    confirmButtonColor: "#DD6B55",
                    confirmButtonText: "Yes",
                    showCancelButton: true,
                    cancelButtonText: "No",
                    closeOnConfirm: true,
                    closeOnCancel: true
                }, function(isConfirm) {
                    if (isConfirm) {
                        removeAllFloatingImages();
                        syncFloatingImage(-2, {});
                    }
                });
            } else {
                // Create file input for image upload
                console.log("Calling promptForImageUpload");
                promptForImageUpload();
            }
        });
    }
}

// Function to update button text
function updateButtonText() {
    if (floatingImageButton) {
        if (window.storedFloatingImages.length > 0) {
            floatingImageButton.innerHTML = '<i class="fas fa-image"></i> Clear Images';
        } else {
            floatingImageButton.innerHTML = '<i class="fas fa-image"></i> Upload Image';
        }
    }
}

// Function to prompt for image upload
function promptForImageUpload() {
    console.log("promptForImageUpload called");
    var fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.style.display = "none";
    
    fileInput.addEventListener("change", function(e) {
        var file = e.target.files[0];
        if (file) {
            console.log("File selected:", file.name, file.type);
            // Check if file is an image
            if (file.type.startsWith('image/')) {
                // Create FileReader to convert file to data URL
                var reader = new FileReader();
                reader.onload = function(e) {
                    console.log("File read successfully, creating floating image");
                    // Create new floating image with uploaded file
                    var newImage = new FloatingImage({
                        imageUrl: e.target.result,
                        top: helpers.pxTOvh(100),
                        left: helpers.pxTOvw(50)
                    }, true);
                    
                    updateButtonText();
                };
                reader.readAsDataURL(file);
            } else {
                alert("Please select a valid image file.");
            }
        }
        // Remove the input element
        document.body.removeChild(fileInput);
    });
    
    // Add to body and trigger click
    document.body.appendChild(fileInput);
    fileInput.click();
}

// Remove method for FloatingImage
FloatingImage.prototype.remove = function() {
    if (this.floatingImageElement && this.floatingImageElement.parentNode) {
        this.floatingImageElement.parentNode.removeChild(this.floatingImageElement);
    }
};

// Initialize on load
function onLoad() {
    chrome.storage.local.get(["enable_floating_images", "floatingImages"], function(result) {
        var enabled = result.enable_floating_images;
        var images = result.floatingImages;
        
        if (images) {
            try {
                window.storedFloatingImages = JSON.parse(images);
            } catch (e) {
                window.storedFloatingImages = [];
            }
        }
        
        footer = document.getElementById("footer");
        
        // Enable floating images by default if not set
        if (enabled === undefined || enabled === "yes") {
            loadFloatingImages();
        }
        
        messageHandle();
    });
}

// Start the floating images functionality
console.log("Floating images script loaded");
onLoad();
