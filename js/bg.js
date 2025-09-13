chrome.action.onClicked.addListener(function(tab) {
    chrome.tabs.create({ 
url: "index.html"
 });
});

chrome.runtime.onInstalled.addListener(function() {
	chrome.tabs.create({ url: "https://gameograf.com/?utm_source=install&utm_medium=link&utm_campaign=bg&utm_content=imagesinstall"});
 
});


if(chrome.runtime.setUninstallURL) {
  chrome.runtime.setUninstallURL('https://gameograf.com/?utm_source=uninstall&utm_medium=link&utm_campaign=bg&utm_content=uninstall');
} else {
}

chrome.runtime.onInstalled.addListener(function (object) {
 
    chrome.storage.local.get(['enable_note','shortcut_sts', 'favs', 'shortcuts','timeformat', 'enable_floating_images', 'floatingImages'], function(newtab) {
    	if(!newtab.enable_note){
            chrome.storage.local.set({enable_note: 'yes'});
        }
        if(!newtab.timeformat){
    		chrome.storage.local.set({timeformat: '24h'});
    	}
        if(!newtab.shortcut_sts){
    		chrome.storage.local.set({shortcut_sts: 'Show'});
    	}
        if(!newtab.favs){
            chrome.storage.local.set({favs: '[]'});
        }
    	if(!newtab.shortcuts){
    		chrome.storage.local.set({shortcuts: '[]'});
    	}
        if(!newtab.enable_floating_images){
            chrome.storage.local.set({enable_floating_images: 'yes'});
        }
        if(!newtab.floatingImages){
            chrome.storage.local.set({floatingImages: '[]'});
        }
	});
		
	
});

chrome.runtime.onMessage.addListener(function(t, a, o) {
  if (t.topSites) {
      chrome.topSites.get(function(e) {
          o(e);
      });
      return true;
  }
  
  if (t.floatingImageChange) {
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
          chrome.tabs.sendMessage(tabs[0].id, {updateFloatingImage: t}, function(response) {});
      });
      return true;
  }
});
