document.getElementById("uninstall-link").addEventListener("click", (event) => {
    event.preventDefault();
    if (confirm("Are you sure you want to remove this extension?")) {
        chrome.management.uninstallSelf({ showConfirmDialog: false }, () => {
            alert("The extension was removed successfully.");
        });
    }
});
