const currentUserName = data.userName;
const currentUserProfilePic = data.profilePicUrl;
const totalContacts = data.totalRecords;

let activeChat = "";
let randomNumber = 1;
let emojiShown = false;
let emojisData = "";

const connection = new signalR.HubConnectionBuilder().withUrl('/signalRHub').withAutomaticReconnect().build();
connection.start().catch(err => console.error(err.toString()));

document.addEventListener("DOMContentLoaded", function () {

    document.querySelectorAll(".chatTime").forEach(e => {
        const unformattedDate = e.dataset.time;
        const date = DateProcessing(unformattedDate);
        e.innerHTML = date;
    })

    document.addEventListener("click", e => {
        if (!document.getElementById("chatPane").contains(e.target)) {
            activeChat = "";
            connection.invoke("RemoveLiveChat");
        }
    }); 

    let contactsLoading = false;
    let loadedContacts = 6;
    let contactsPageNum = 2;
    const contactsDisplay = document.getElementById("contacts");

    contactsDisplay.addEventListener("scroll", async () => {
        const reachedBottom = contactsDisplay.scrollTop + contactsDisplay.clientHeight >= contactsDisplay.scrollHeight - 10;
        if (reachedBottom && !contactsLoading && loadedContacts <= totalContacts) {
            contactsLoading = true;
            await loadMoreContacts(contactsPageNum);
            contactsPageNum++;
            loadedContacts += 6;
        }
        if (!reachedBottom) contactsLoading = false;
    });

});

toastr.options = {
    "closeButton": true,
    "positionClass": "toast-top-right",
    "timeOut": "500"
};


const clickEventListenerMethods =
{
    async DisplayChat(e)
    {
        if (window.innerWidth <= 768) {
            document.getElementById('chatPane').classList.remove('d-none');
            document.getElementById('contactsPane').classList.add('d-none');
        }

        try
        {
            const userId = e.target.dataset.userid;
            const contactName = e.target.dataset.contactname;
            const contactLastName = e.target.dataset.lastname;
            let profilePic = e.target.dataset.picture;
            if (profilePic === "null") profilePic = "";

            let displayMsg = document.getElementById("messagesContainer");
            displayMsg.innerHTML = "";            

            const dispayProfile = document.getElementById("chatHeader");
            dispayProfile.innerHTML = "";
            dispayProfile.innerHTML =
                `${profilePic ? `<img src="${profilePic}" class="rounded-circle me-2 border border-2 border-success clickable" data-action="ViewContactProfile" data-id="${userId}" style="width:55px; height: 55px; object-fit: cover;" />`
                              : `<div class="me-2 avatar-lg rounded-circle bg-primary border border-2 border-success text-white d-flex align-items-center justify-content-center clickable" style="width: 55px;height: 55px;" data-action="ViewContactProfile" data-id="${userId}">
                                    ${contactName ? contactName.charAt(0).toUpperCase() : `?`}
                                </div>`
                 }
                 <div class="flex-grow-1">
                    <strong class="clickable" data-action="ViewContactProfile" data-id="${userId}">${contactName.charAt(0).toUpperCase() + "" + contactName.slice(1) + " " + contactLastName.charAt(0).toUpperCase() + "" + contactLastName.slice(1)}</strong>
                    <div class="small text-muted" id="chatStatus">Last seen : date</div>
                 </div>
                 <button data-action="BackToContacts" class="btn btn-link d-md-none clickable text-decoration-none fs-2">&larr;</button>`;

            const response = await fetch(`/Home/GetAllChats?userId=${userId}`, { method: "GET" });
            const results = await response.json();
            if (results.error) return displayMsg.innerHTML = `<div class="text-center py-3">
                                                                  <div class="display-1 text-muted mb-1">
                                                                       <i class="bi bi-exclamation-triangle fs-1 text-danger"></i>
                                                                   </div>
                                                                   <h6 class="mb-1">Technical Issue!<br />We currently attending to the issue.</h6>
                                                                   <p class="text-muted mb-4">Please refresh or try again later. </p>
                                                                   <button class="btn btn-primary btn-sm btn-lg action-btn" data-action="DisplayChat" data-userid="${userId}" data-contactname="${contactName}" data-lastname="${contactLastName}" data-picture="${profilePic}" >
                                                                         <i class="bi bi-plus-circle me-2"></i>Refresh
                                                                   </button>
                                                               </div>`;

            renderChats(results.data, userId, contactName, contactLastName, profilePic, results.totalRecords);            

            activeChat = userId;
            await connection.invoke("LiveChat");          
        } catch (error) { 
            document.getElementById("messagesContainer").innerHTML = `<div class="text-center py-3">
                                                                          <div class="display-1 text-muted mb-1">
                                                                              <i class="bi bi-exclamation-triangle fs-1 text-danger"></i>
                                                                           </div>
                                                                           <h6 class="mb-1">Technical Issue!<br />We currently attending to the issue.</h6>
                                                                           <p class="text-muted mb-4">Please refresh or try again later. </p>
                                                                           <button class="btn btn-primary btn-sm btn-lg action-btn" onclick="window.location.href='/Home/Chats';">
                                                                                  <i class="bi bi-plus-circle me-2"></i>Refresh
                                                                           </button>
                                                                       </div>`;
        }
    },

    async ShowEmojis(e)
    {
        e.stopPropagation();
        const emojiPicker = document.getElementById("emojiPicker");

        if (emojiShown)
        {
            emojiPicker.classList.toggle("d-none");
            return;
        }

        const userId = e.target.dataset.userid;       
        emojiPicker.classList.toggle("d-none");

        if (!emojisData) {
            const res = await fetch('/data/emoji.json');
            if (res.ok) emojisData = await res.json();
        } 

        let categories = [];
        categories.push({ data: emojisData.filter(item => item.group === 0), category: ".smiley-list", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 1), category: ".peopleandfood-list", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 4), category: ".foodanddrink-list", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 3), category: ".animalandnature", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 5), category: ".travelandplace", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 6), category: ".activities", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 7), category: ".objects", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 8), category: ".symbols", id: userId });
        categories.push({ data: emojisData.filter(item => item.group === 9), category: ".flag", id: userId });
        
        categories.forEach(cat => {            
            let supportedEmoji = [];
            const unfilteredEmojis = cat.data;
            unfilteredEmojis.forEach(x => { if (x.version <= 12) supportedEmoji.push(x); });
            EmojisCategory(supportedEmoji, cat.category, cat.id);
        });

        emojiShown = true;

        document.addEventListener("click", e => {
            const sendMsgForm = document.getElementById(`sendMsgForm-${userId}`);
            if (sendMsgForm && !sendMsgForm.contains(e.target))
            {
                activeChat === userId ? emojiPicker.classList.add("d-none") : emojiShown = false;
            } 
        });
    },

    SelectedEmoji(e) {
        const emoji = e.target.dataset.emoji;
        const userId = e.target.dataset.userid;
        const messageInput = document.getElementById(`messageInput-${userId}`);

        const start = messageInput.selectionStart;
        const end = messageInput.selectionEnd;

        messageInput.setRangeText(emoji, start, end, "end");
        messageInput.focus();

        document.getElementById("sendMsgBtn").classList.remove("d-none");
    },


    ViewContactProfile(e) {
        const userId = e.target.dataset.id;
        window.location.href = `ExternalUserProfile?userId=${userId}`;
    },

    BackToContacts() {
        document.getElementById('chatPane').classList.add('d-none');
        document.getElementById('contactsPane').classList.remove('d-none');
    }

};

const inputEventListenerMethod =
{
    async SendMessageTextArea(e) {
        const friendName = e.target.dataset.name;
        const lastName = e.target.dataset.lastname;
        const userId = e.target.dataset.id;
        const pic = e.target.dataset.picture;
        const time = e.target.dataset.time;
        const sendMsgBtn = document.getElementById("sendMsgBtn");
        sendMsgBtn.classList.toggle("d-none", e.target.value.trim() === "");
        
        if (e.target.value.trim() != "") {
            e.target.style.height = Math.min(e.target.scrollHeight, 325) + 'px';
            const msgContent = document.getElementById("messagesContainer");
            msgContent.scrollTop = msgContent.scrollHeight;

            await connection.invoke('IsTypingMessage', friendName);

            const unreadMsgIcon = document.getElementById(`unreadMsgIcon-${userId}`);
            if (unreadMsgIcon)
            {
                document.getElementById(`messageInfo-${userId}`).innerHTML =
                    `<small class="text-muted flex-shrink-0" id="contactMsgXTime-${userId}" data-time="${time}" data-action="DisplayChat" data-userid="${userId}" data-contactname="${friendName}" data-lastname="${lastName}" data-picture="${pic}" style="white-space: nowrap; margin-left: 8px;">${moreContactsDate(time)}</small>`;

                document.getElementById(`message-${userId}`).innerHTML =
                    `<small class="text-muted text-truncate" data-action="DisplayChat" data-userid="${userId}" data-contactname="${friendName}" data-lastname="${lastName}" data-picture="${pic}">
                         ${Message}
                    </small>`;
            } 

            const emojiDisplay = document.getElementById("emojiPicker");
            if (emojiDisplay) emojiDisplay.classList.add("d-none");
        }else{
            e.target.style.height = 1 + 'rem';
        }
    },

    EmojiSearch(e)
    {
        const userId = e.target.dataset.userid;
        if (e.target.value.trim() != "")
        {      
            const emojiPanel = document.querySelector(".searchEmoji-panel");
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove("active"));            
            document.getElementById("searchEmojiPane").classList.remove("d-none");
            let emojis = [];

            emojisData.forEach(d => {
                if (d.version <= 12)
                {                       
                    const filteredEmojis = Object.entries(d.tags).filter(x => x.toString().toLowerCase().includes(e.target.value.trim()));
                    if (filteredEmojis.length > 0) emojis.push(d);                        
                }                    
            }); 

            if (Array.isArray(emojis) && emojis.length > 0)
            {
                emojiPanel.innerHTML = "";
                EmojisCategory(emojis, ".searchEmoji-panel", userId)
            } else {
                emojiPanel.innerHTML = `<div class="alert mt-4 alert-info text-center w-100">No matching emoji found.</div>`;
            }

        } else {
            document.getElementById("smiley").classList.add("active");
            document.querySelector(".searchEmoji-panel").innerHTML = "";            
        }
    }

};

const submmissionEventListenerMethods =
{
    async SendMsgForm(e) {
        e.preventDefault();
        const form = e.target;
        const formData = new FormData(form);
        const userId = formData.get("ToUserId");
        const userName = formData.get("ToUserName");
        const message = formData.get("Message");
        const lastName = formData.get("ToLastName");
        const profilePic = formData.get("ToUserProfilePicUrl");
        const dateNow = new Date();
        const chatDisplay = document.getElementById("messagesContainer");

        try
        {
            const response = await fetch(form.action, { method: "POST", body: new FormData(form) });
            const res = await response.json();

            if (res.success)
            {
                const newChat = document.getElementById("newChat");
                if (newChat) newChat.classList.add("d-none");
                
                const liveMsgTimeRandomNum = Math.floor(Math.random() * 250) + 1;
                randomNumber = Math.floor(Math.random() * 250) + 1;
                const newMsgInfo = `<div class="d-flex justify-content-end text-white no-word-break" >
                                         <small class="justnow-${liveMsgTimeRandomNum}" data-msgtime="${dateNow}">now</small>
                                         <i class="bi bi-check" id="msgCheckIcon-${randomNumber}"></i>
                                     </div>`;

                const newShortMsgInfo = `<div class="justify-content-end mt-2 text-white no-word-break" >
                                             <small class="justnow-${liveMsgTimeRandomNum}" data-msgtime="${dateNow}">now</small>
                                             <i class="bi bi-check" id="msgCheckIcon-${randomNumber}"></i>
                                         </div>`;

                if (message.length < 10)
                {
                    chatDisplay.insertAdjacentHTML("beforeend",
                        `<div class="d-flex mb-3 justify-content-end" id="dbSent"> 
                            <div class="card shadow-sm row bg-primary text-white">
                                <div class="d-flex gap-1 small">${message + newShortMsgInfo}</div>
                            </div>
                        </div>`);                   
                } else {
                    chatDisplay.insertAdjacentHTML("beforeend",
                        `<div class="d-flex mb-3 justify-content-end" id="dbSent">
                           <div class="d-flex" style="max-width: 47%;">
                               <div style="max-width: 100%;">
                                   <div class="card shadow-sm d-flex row bg-primary text-white" style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap;">
                                       <div class="small">${message}</div>
                                       <div class="small">${newMsgInfo}</div>
                                   </div>
                               </div>
                           </div>
                        </div>`);              
                }
                

                const el = chatDisplay.lastElementChild;
                el.setAttribute('tabindex', '-1');
                setTimeout(() => el.focus(), 0);

                const msgContent = document.getElementById("messagesContainer");
                msgContent.scrollTop = msgContent.scrollHeight;

                const sendMsgTextArea = document.getElementById(`messageInput-${userId}`);
                sendMsgTextArea.value = '';
                sendMsgTextArea.style.height = '1rem';
                document.getElementById("sendMsgBtn").classList.add("d-none");

                const parent = document.getElementById("contactUsers");
                const contact = document.getElementById(`contactId-${userId}`);
                parent.prepend(contact);

                document.getElementById(`messageInfo-${userId}`).innerHTML =
                    `<small class="text-muted flex-shrink-0 justnow-${liveMsgTimeRandomNum}" data-msgtime="${dateNow}" id="contactMsgTime-${userId}" data-time="${dateNow}" data-action="DisplayChat" data-userid="${userId}" data-contactname="${userName}" data-lastname="${lastName}" data-picture="${profilePic}" style="white-space: nowrap; margin-left: 8px;">now</small>`;

                document.getElementById(`message-${userId}`).innerHTML =
                    `<span class="text-muted small text-truncate">${message}</span>
                         <i class="bi bi-check text-success" id="newContactCheckIcon-${userId}" data-action="DisplayChat" data-userid="${userId}" data-contactname="${userName}" data-lastname="${lastName}" data-picture="${profilePic}"></i>`;

                await connection.invoke('SendPrivateMessage', userName, message, userId);
                const emojis = document.getElementById("emojiPicker");
                if (emojis) { emojis.classList.add("d-none"); emojiShown = false; }

                setInterval(() => {
                    document.querySelectorAll(`.justnow-${liveMsgTimeRandomNum}`).forEach(e => {
                        e.textContent = chatsDate(dateNow);
                    });
                }, 61_000)

            }else {
                const newChat = document.getElementById("newChat");
                if (newChat) newChat.classList.add("d-none");

                const errorMsgRandomNumber = Math.floor(Math.random() * 250) + 1;

                const shortMsgInfoError = `<div class="d-flex justify-content-end mt-2 gap-1 no-word-break">
                                               <small class="msgErrTime-${errorMsgRandomNumber}">now</small>
                                               <i class="bi bi-exclamation-circle-fill text-danger"></i>
                                           </div>`;

                const newMsgInfoError = `<div class="d-flex justify-content-end text-white no-word-break" >
                                             <small class="msgErrTime-${errorMsgRandomNumber}">now</small>
                                             <i class="bi bi-exclamation-circle-fill text-danger"></i>
                                         </div>`;

                if (message.length < 10)
                {
                    chatDisplay.insertAdjacentHTML("beforeend",
                        `<div class="d-flex mb-3 justify-content-end">
                            <div class="d-flex" style="max-width: 47%;">
                                <div style="max-width: 100%;">
                                    <div class="card shadow-sm d-flex row bg-primary text-white">
                                        <div class="small d-flex gap-1">${message + shortMsgInfoError}</div>
                                    </div>                                                                      
                                </div>
                            </div>
                        </div>`
                    );
                }else {
                    chatDisplay.insertAdjacentHTML("beforeend",
                        `<div class="d-flex mb-3 justify-content-end">
                            <div class="d-flex" style="max-width: 47%;">
                                <div style="max-width: 100%;">
                                   <div class="card shadow-sm d-flex row bg-primary text-white" style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap;">
                                       <div class="small">${message}</div>
                                       <div class="small">${newMsgInfoError}</div>
                                   </div>
                                </div>
                            </div>
                        </div>`
                    );
                }                          

                const el = chatDisplay.lastElementChild;
                el.setAttribute('tabindex', '-1');
                setTimeout(() => el.focus(), 0);

                const msgContent = document.getElementById("messagesContainer");
                msgContent.scrollTop = msgContent.scrollHeight;

                const sendMsgTextArea = document.getElementById(`messageInput-${userId}`);
                sendMsgTextArea.value = '';
                sendMsgTextArea.style.height = '1rem';
                document.getElementById("sendMsgBtn").classList.add("d-none");

                const parent = document.getElementById("contactUsers");
                const contact = document.getElementById(`contactId-${userId}`);
                parent.prepend(contact);

                document.getElementById(`messageInfo-${userId}`).innerHTML =
                    `<small class="text-muted flex-shrink-0" id="newMsgErrContactTime-${errorMsgRandomNumber}" data-action="DisplayChat" data-userid="${userId}" data-contactname="${userName}" data-lastname="${lastName}" data-picture="${profilePic}" style="white-space: nowrap; margin-left: 8px;">now</small>`;
            
                document.getElementById(`message-${userId}`).innerHTML =
                    `<span class="text-muted text-truncate small">${message}</span>
                     <i class="bi- bi-exclamation-circle-fill text-danger"></i>`;

                const emojis = document.getElementById("emojiPicker");
                if (emojis) { emojis.classList.add("d-none"); emojiShown = false; }
                
                setInterval(() => {
                    document.querySelectorAll(`.msgErrTime-${errorMsgRandomNumber}`).forEach(e => {
                        e.innerHTML = moreContactsDate(dateNow);
                    });
                    document.getElementById(`newMsgErrContactTime-${errorMsgRandomNumber}`).innerHTML = chatsDate(dateNow);
                }), 61_000;
            }
        }catch (error) {
            document.getElementById("dbSent").classList.add("d-none");
            const newChat = document.getElementById("newChat");
            if (newChat) newChat.classList.add("d-none");

            const errorMsgRandomNumber = Math.floor(Math.random() * 250) + 1;

            const shortMsgInfoError = `<div class="d-flex justify-content-end mt-2 gap-1 no-word-break">
                                               <small class="msgErrTime-${errorMsgRandomNumber}">now</small>
                                               <i class="bi bi-exclamation-circle-fill text-danger"></i>
                                           </div>`;

            const newMsgInfoError = `<div class="d-flex justify-content-end text-white no-word-break" >
                                             <small class="msgErrTime-${errorMsgRandomNumber}">now</small>
                                             <i class="bi bi-exclamation-circle-fill text-danger"></i>
                                         </div>`;

            if (message.length < 10) {
                chatDisplay.insertAdjacentHTML("beforeend",
                    `<div class="d-flex mb-3 justify-content-end">
                            <div class="d-flex" style="max-width: 47%;">
                                <div style="max-width: 100%;">
                                    <div class="card shadow-sm d-flex row bg-primary text-white">
                                        <div class="small d-flex gap-1">${message + shortMsgInfoError}</div>
                                    </div>                                                                      
                                </div>
                            </div>
                        </div>`
                );
            } else {
                chatDisplay.insertAdjacentHTML("beforeend",
                    `<div class="d-flex mb-3 justify-content-end">
                            <div class="d-flex" style="max-width: 47%;">
                                <div style="max-width: 100%;">
                                   <div class="card shadow-sm d-flex row bg-primary text-white" style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap;">
                                       <div class="small">${message}</div>
                                       <div class="small">${newMsgInfoError}</div>
                                   </div>
                                </div>
                            </div>
                        </div>`
                );
            }

            const el = chatDisplay.lastElementChild;
            el.setAttribute('tabindex', '-1');
            setTimeout(() => el.focus(), 0);

            const msgContent = document.getElementById("messagesContainer");
            msgContent.scrollTop = msgContent.scrollHeight;

            const sendMsgTextArea = document.getElementById(`messageInput-${userId}`);
            sendMsgTextArea.value = '';
            sendMsgTextArea.style.height = '1rem';
            document.getElementById("sendMsgBtn").classList.add("d-none");

            const parent = document.getElementById("contactUsers");
            const contact = document.getElementById(`contactId-${userId}`);
            parent.prepend(contact);

            document.getElementById(`messageInfo-${userId}`).innerHTML =
                `<small class="text-muted flex-shrink-0" id="newMsgErrContactTime-${errorMsgRandomNumber}" data-action="DisplayChat" data-userid="${userId}" data-contactname="${userName}" data-lastname="${lastName}" data-picture="${profilePic}" style="white-space: nowrap; margin-left: 8px;">now</small>`;

            document.getElementById(`message-${userId}`).innerHTML =
                `<span class="text-muted text-truncate small">${message}</span>
                     <i class="bi- bi-exclamation-circle-fill text-danger"></i>`;

            const emojis = document.getElementById("emojiPicker");
            if (emojis) { emojis.classList.add("d-none"); emojiShown = false; }

            setInterval(() => {
                document.querySelectorAll(`.msgErrTime-${errorMsgRandomNumber}`).forEach(e => {
                    e.innerHTML = moreContactsDate(dateNow);
                });
                document.getElementById(`newMsgErrContactTime-${errorMsgRandomNumber}`).innerHTML = chatsDate(dateNow);
            }), 61_000;
        }

    }
}

document.addEventListener("click", function (e) {
    const action = e.target.dataset.action;
    if (!action) return;
    const handler = clickEventListenerMethods[action];
    if (handler) handler(e);
});

document.addEventListener("input", function (e) {
    const action = e.target.dataset.action;
    if (!action) return;
    const handler = inputEventListenerMethod[action];
    if (handler) handler(e);
});

document.addEventListener("submit", function (e) {
    const action = e.target.dataset.action;
    if (!action) return;
    const handler = submmissionEventListenerMethods[action];
    if (handler) handler(e);
});

window.addEventListener('resize', function () {
    if (window.innerWidth <= 768) {
        document.getElementById('chatPane').classList.add('d-none');
    }
});


async function loadMoreContacts(pageNum)
{
    const display = document.getElementById("contactUsers");
    try
    {
        const results = await fetch(`Chats?PageNumber=${pageNum}`, { method: "GET", headers: { "X-Requested-With": "XMLHttpRequest" } });
        const res = await results.json();
        const contactData = res.data;

        const contactsHtml = contactData.map(friend => {
            const formatDate = moreContactsDate(friend.sentOn);
            return ` <div class="d-flex gap-1 border-bottom py-3 chat-contact clickable" id="contactId-${friend.userId}" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}">
                            ${friend.profilePicUrl ? `<img src="${friend.profilePicUrl}" class="rounded-circle flex-shrink-0" style="width:45px; height:45px; object-fit: cover;" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}" />`
                                : `<div class="avatar rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0"
                                       style="width:44px; height:44px; min-width:44px; min-height:44px;" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}">
                                            ${friend.userName.charAt(0).toUpperCase()}
                                    </div>`
                            }
                            <div class="flex-grow-1 overflow-hidden">
                                <div class="d-flex justify-content-between">
                                    <h6 class="mb-1 text-truncate" style="max-width: 70%;" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}">
                                        ${friend.userName.charAt(0).toUpperCase() + friend.userName.slice(1) + " " + friend.lastName.charAt(0).toUpperCase() + friend.lastName.slice(1)}
                                    </h6>
                                    ${friend.unreadMsgCount > 0 && friend.sender != "CurrentUser" ? `<div id="unreadMsgIcon-${friend.userId}" class="avatar rounded-circle bg-primary text-white small align-items-center justify-content-center flex-shrink-0" style="width: 17px; height: 17px;">${friend.unreadMsgCount}</div>`
                                        : `<small class="text-muted flex-shrink-0 chatTime" id="contactMsgTime-${friend.userId}" data-time="${friend.sentOn}" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}" style="white-space: nowrap; margin-left: 8px;">${formatDate}</small>`
                                    }
                                    <small class="text-muted flex-shrink-0 d-none chatTime" id="contactMsgXTime-${friend.userId}" data-time="${friend.sentOn}" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}" style="white-space: nowrap; margin-left: 8px;"></small>
                                </div>
                                <div class="d-flex justify-content-between" id="message-${friend.userId}">
                                    <span class="mb-0 text-truncate text-muted small" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}">
                                        ${friend.message}
                                    </span>
                                    ${friend.sender === "CurrentUser" && friend.message != `You are now Friends with ${friend.userName.charAt(0).toUpperCase() + friend.userName.slice(1)} Send a Message to Start a Chat.`
                                        ? `<i class="bi bi-check-all ${friend.seen ? "text-primary" : "text-success"}" id="contactMsgCheckIcon-${friend.userId}" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}"></i>` : ""
                                    }
                                    ${friend.unreadMsgCount > 0 ? `<small class="text-muted flex-shrink-0 chatTime" id="contactMsgTime-${friend.userId}" data-time="${friend.sentOn}" data-action="DisplayChat" data-userid="${friend.userId}" data-contactname="${friend.userName}" data-lastname="${friend.lastName}" data-picture="${friend.profilePicUrl}" style="white-space: nowrap; margin-left: 8px;">${formatDate}</small>` : ""}
                                </div>
                            </div>
                        </div>`
        }).join("");
        display.insertAdjacentHTML("beforeend", contactsHtml);

    }catch (error) {       
        display.insertAdjacentHTML("beforeend", `<div class="text-center py-3">
                                                     <div class="display-1 text-muted mb-1">
                                                         <i class="bi bi-exclamation-triangle fs-1 text-danger"></i>
                                                     </div>
                                                     <h6 class="mb-1">Technical Issue!<br />We currently attending to the issue.</h6>
                                                     <p class="text-muted mb-4">Please refresh or try again later. </p>
                                                     <button class="btn btn-primary btn-sm btn-lg action-btn" onclick="window.location.href='/Home/Chats';">
                                                           <i class="bi bi-plus-circle me-2"></i>Refresh
                                                     </button>
                                                  </div>`);
    }
}

function renderChats(data, userId, contactName, contactLastName, profilePicture, totalMsg)
{
    let displayMsg = document.getElementById("messagesContainer");
    let contacMsgTime = "";
    let contactMessage = "";
    let newFriend = "";
    let newFriendTime = "";
    displayMsg.innerHTML = "";   

    data.map(msg => {
        if (msg.message === "DeletedChat") return displayMsg;
        contacMsgTime = msg.sentOn;
        newFriendTime = msg.message === "NewChat" ? msg.sentOn : "";
        contactMessage = msg.message;
        const isMine = msg.userName === currentUserName;
        let userImage = "";
        const div = document.createElement('div');
        div.className = 'd-flex mb-3 ' + (isMine ? 'justify-content-end' : 'justify-content-start');
        newFriend = msg.message === "NewChat";
        profilePicture ? userImage = `<img src="${profilePicture}" class="rounded-circle me-3 shrink-0 clickable" style="width: 30px; height: 30px; object-fit: cover;" data-action="ViewContactProfile" data-id="${userId}" />`
            : userImage = `<div class='avatar rounded-circle me-3 bg-primary text-white d-flex align-items-center justify-content-center small flex-shrink-0 clickable'
                               style='width: 30px; height: 30px;' data-action="ViewContactProfile" data-id="${userId}">
                                   ${contactName.charAt(0).toUpperCase()}
                           </div>`;

        if (newFriend)
        {
            div.className = 'd-flex justify-content-center my-3';
            div.innerHTML = `<div id="newChat" class="friend-alert-message text-center px-4 py-2">
                                 <p>You are now Friends with ${contactName.charAt(0).toUpperCase() + contactName.slice(1)} Send a Message to Start a Chat.</p>
                             </div>`;
        }else {
            let sentByMe = "";
            let seenMsgCheckIcon = "";

            if (isMine)
            {
                msg.seen ? seenMsgCheckIcon = '<i class="bi bi-check-all" style="color : #00FFFF"></i>'
                         : seenMsgCheckIcon = '<i class="bi bi-check-all text-white"></i>';

                sentByMe = `<div class="d-flex justify-content-end no-word-break">
                                <small class="small text-white msgTime" data-msgtime="${msg.sentOn}"></small>
                                ${seenMsgCheckIcon}
                            </div>`;
            }
            const msgInfo = isMine ? sentByMe : `<div class="d-flex justify-content-end small text-muted msgTime no-word-break" data-msgtime="${msg.sentOn}"></div>`;

            const shortMsgInfo = isMine ? `<span class="justify-content-end mt-2 no-word-break"> <small class="small text-white msgTime" data-msgtime="${msg.sentOn}"></small> ${seenMsgCheckIcon} </span>`
                                        : `<span class="justify-content-end mt-2 small text-muted msgTime no-word-break" data-msgtime="${msg.sentOn}"></span>`;

            if (msg.message.length < 20)
            {
                div.innerHTML = `
                    <div class="d-flex" style="max-width: 47%;">
                        ${!isMine ? userImage : ''}
                        <div style="max-width: 100%;">
                           <div class="card shadow-sm row ${isMine ? 'bg-primary text-white' : 'bg-white'}">
                               <div class="small d-flex gap-1">${msg.message + shortMsgInfo}</div>
                           </div>
                        </div>
                    </div>`;
            }else {
                div.innerHTML = `
                    <div class="d-flex" style="max-width: 47%;">
                        ${!isMine ? userImage : ''}
                        <div style="max-width: 100%;">
                           <div class="card shadow-sm d-flex row ${isMine ? 'bg-primary text-white' : 'bg-white'}" style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap;">
                               <div class="small">${msg.message}</div>
                               <div class="small">${msgInfo}</div>
                           </div>
                        </div>
                    </div>`;
            }           
        }  

        displayMsg.appendChild(div);       
        document.getElementById("sendMsgInput").innerHTML =
           `<form action="SendMessage" data-action="SendMsgForm" id="sendMsgForm-${userId}" method="post" enctype="multipart/form-data" class="d-flex position-relative">
                 <input type="hidden" name="ToUserName" value="${contactName}"/>
                 <input type="hidden" name="ToLastName" value="${contactLastName}"/>
                 <input type="hidden" name="ToUserId" value="${userId}"/>
                 <input type="hidden" name="ToUserProfilePicUrl" value="${profilePicture}"/>
                 
                 <div id="emojiPicker" class="d-none position-absolute mb-1 bottom-100 bg-white border rounded shadow p-2" style="z-index: 1; min-width : 99%; max-height: 250px;">
                    <ul class="nav nav-tabs mb-2" id="emojiTabs" role="tablist">
                        <li class="nav-item" role="presentation">
                            <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#smiley" type="button" role="tab">
                                😀
                            </button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#food" type="button" role="tab">
                                🍉
                            </button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#people" type="button" role="tab">
                                👋
                            </button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#animalsandnature" type="button" role="tab">
                                🐶
                            </button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#placesandtravel" type="button" role="tab">
                                🏡
                            </button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#activity" type="button" role="tab">
                                ⚽
                            </button>
                        </li>
                          <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#object" type="button" role="tab">
                                🥽
                            </button>
                        </li>
                          <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#symbol" type="button" role="tab">
                                ⛔
                            </button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button class="nav-link" data-bs-toggle="tab" data-bs-target="#flags" type="button" role="tab">
                                🚩
                            </button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <input class="nav-item form-control" data-action="EmojiSearch" data-userid="${userId}" placeholder="search......."/>
                        </li>
                    </ul>                    

                    <div class="tab-content" id="emojiContent" style="max-height: 180px; overflow-y: auto;">
                        <div class="tab-pane fade show active" id="smiley" role="tabpanel">
                            <div class="smiley-list"></div>                             
                        </div>
                        <div class="tab-pane fade" id="food"  role="tabpanel">
                            <div class="foodanddrink-list"></div>
                        </div>
                        <div class="tab-pane fade" id="people" role="tabpanel">
                              <div class="peopleandfood-list"></div>
                        </div>
                        <div class="tab-pane fade" id="animalsandnature" role="tabpanel">
                              <div class="animalandnature"></div>
                        </div>
                        <div class="tab-pane fade" id="placesandtravel" role="tabpanel">
                              <div class="travelandplace"></div>
                        </div>
                        <div class="tab-pane fade" id="activity" role="tabpanel">
                              <div class="activities"></div>
                        </div>
                          <div class="tab-pane fade" id="object" role="tabpanel">
                              <div class="objects"></div>
                        </div>
                          <div class="tab-pane fade" id="symbol" role="tabpanel">
                              <div class="symbols"></div>
                        </div>
                        <div class="tab-pane fade" id="flags" role="tabpanel">
                              <div class="flag"></div>
                        </div> 
                    </div> 
                    
                     <div class="d-none" id="searchEmojiPane" style="max-height: 180px; overflow-y: auto;">
                         <div class="searchEmoji-panel"></div>
                     </div>
                 </div>

                 <textarea id="messageInput-${userId}" name="Message" class="form-control ms-2 me-2 mb-0" data-action="SendMessageTextArea" data-name="${contactName}" data-time="${contacMsgTime.at(-1)}" data-id="${userId}" data-lastname="${contactLastName} data-picture="${profilePicture}" placeholder="Type a message..." maxlength="2000" autocomplete="off" style="height: 1rem;"></textarea>

                 <div type="button" id="emojiButton" class="btn btn-light btn-sm position-absolute align-self-end end-0 me-5 px-4 mt-1 border-0 bg-transparent" data-action="ShowEmojis" data-userid="${userId}">
                       <i class="fa-regular fa-face-smile" data-action="ShowEmojis" data-userid="${userId}"></i>
                 </div>
                 
                 <button id="sendMsgBtn" class="btn btn-primary align-self-end d-none h-50 rounded-pill px-3 mb-0 lh-2 flex-shrink-0" type="submit">
                      <i class="bi bi-send"></i>
                 </button>
           <form>`;
    });  

    const unreadMsgIcon = document.getElementById(`unreadMsgIcon-${userId}`);
    if (unreadMsgIcon)
    {
        unreadMsgIcon.classList.add("d-none");
        if (newFriend)
        {
            document.getElementById(`messageInfo-${userId}`).innerHTML =
                `<small class="text-muted flex-shrink-0" data-action="DisplayChat" data-userid="${userId}" data-contactname="${contactName}" data-lastname="${contactLastName}" data-picture="${profilePicture}" style="white-space: nowrap; margin-left: 8px;">${moreContactsDate(newFriendTime)}</small>`;

            document.getElementById(`message-${userId}`).innerHTML =
              `<small class="text-muted text-truncate" data-action="DisplayChat" data-userid="${userId}" data-contactname="${contactName}" data-lastname="${contactLastName}" data-picture="${profilePicture}">
                    You are now Friends with ${contactName.charAt(0).toUpperCase() + contactName.slice(1)} Send a Message to Start a Chat.
              </small>`;
        } else {
            document.getElementById(`messageInfo-${userId}`).innerHTML =
                `<small class="text-muted flex-shrink-0" data-action="DisplayChat" data-userid="${userId}" data-contactname="${contactName}" data-lastname="${contactLastName}" data-picture="${profilePicture}" style="white-space: nowrap; margin-left: 8px;">${moreContactsDate(contacMsgTime)}</small>`;

            document.getElementById(`message-${userId}`).innerHTML =
                `<small class="text-muted text-truncate" data-action="DisplayChat" data-userid="${userId}" data-contactname="${contactName}" data-lastname="${contactLastName}" data-picture="${profilePicture}">
                  ${contactMessage}
             </small>`;
        }
    }

    const unreadMsgXIcon = document.getElementById(`unreadMsgXIcon-${userId}`);
    if (unreadMsgXIcon)
    {
        unreadMsgXIcon.classList.add("d-none");
        document.getElementById(`messageInfo-${userId}`).innerHTML =
            `<small class="text-muted flex-shrink-0" data-action="DisplayChat" data-userid="${userId}" data-contactname="${contactName}" data-lastname="${contactLastName}" data-picture="${profilePicture}" style="white-space: nowrap; margin-left: 8px;">${moreContactsDate(contacMsgTime)}</small>`;

        document.getElementById(`message-${userId}`).innerHTML =
            `<small class="text-muted text-truncate" data-action="DisplayChat" data-userid="${userId}" data-contactname="${contactName}" data-lastname="${contactLastName}" data-picture="${profilePicture}">
                  ${contactMessage}
             </small>`;
    }

    document.querySelectorAll(".msgTime").forEach(e => {
        const unformattedDate = e.dataset.msgtime;
        const date = chatsDate(unformattedDate);
        e.innerHTML = date;
    })

    displayMsg.scrollTop = displayMsg.scrollHeight;

    const msgCount = data.length;
    if (msgCount >= 20)
    {
        let msgLoading = false;
        let loadedMsg = msgCount;
        let msgPageNum = 2;
        const displayMsg = document.getElementById("messagesContainer");

        displayMsg.addEventListener("scroll", async () => {
            const reachedTop = displayMsg.scrollTop <= 40;
            if (reachedTop && !msgLoading && loadedMsg <= totalMsg)
            {
                msgLoading = true;
                if (activeChat === userId)
                {
                    await loadMoreMessage(userId, msgPageNum, contactName, profilePicture);
                    msgPageNum++;
                    loadedMsg += msgCount;
                }      
            }
            if (!reachedTop) msgLoading = false;
        });
    }    
}


async function loadMoreMessage(UserId, pageNum, contactName, profilePicture)
{
    const results = await fetch(`GetAllChats?userId=${UserId}&PageNumber=${pageNum}`, { method: "GET" })
    const response = await results.json();
    const res = response.data;

    let displayMsg = document.getElementById("messagesContainer");

    const moreMsgHtml = res.map(msg => {
        if (msg.message === "DeletedChat") return;
        const isMine = msg.userName === currentUserName;
        const formattedDate = chatsDate(msg.sentOn);
        let userImage = "";
        let sentByMe = "";
        let seenMsgCheckIcon = "";

        profilePicture ? userImage = `<img src="${profilePicture}" class="rounded-circle me-3 shrink-0 clickable" style="width: 30px; height: 30px; object-fit: cover;" data-action="ViewContactProfile" data-id="${userId}" />`
                       : userImage = `<div class='avatar rounded-circle me-3 bg-primary text-white d-flex align-items-center justify-content-center small flex-shrink-0 clickable'
                                         style='width: 30px; height: 30px;' data-action="ViewContactProfile" data-id="${UserId}">
                                          ${contactName.charAt(0).toUpperCase()}
                                      </div>`;
  
        if(isMine)
        {
            msg.seen ? seenMsgCheckIcon = '<i class="bi bi-check-all" style="color : #00FFFF"></i>'
                         : seenMsgCheckIcon = '<i class="bi bi-check-all text-white"></i>'
            
            sentByMe = `<div class="d-flex justify-content-end no-word-break">
                            <small class="small text-white">${formattedDate}</small>
                            ${seenMsgCheckIcon}
                        </div>`;
        }
        const msgInfo = isMine ? sentByMe : `<div class="d-flex justify-content-end small text-muted no-word-break">${formattedDate}</div>`;

        const shortMsgInfo = isMine ? `<span class="justify-content-end mt-2 no-word-break"> <small class="small text-white">${formattedDate}</small> ${seenMsgCheckIcon} </span>`
                                    : `<div class="justify-content-end mt-2 small text-muted no-word-break">${formattedDate}</div>`;

        if (msg.message.length < 20) {
            return `<div class="d-flex mb-3 ${isMine ? 'justify-content-end' : 'justify-content-start'}">
                        <div class="d-flex" style="max-width: 47%;">
                            ${!isMine ? userImage : ''}
                            <div style="max-width: 100%;">
                                <div class="card shadow-sm row ${isMine ? 'bg-primary text-white' : 'bg-white'}">
                                    <div class="small d-flex ${isMine ? 'gap-1' : 'gap-2'}">${msg.message + shortMsgInfo}</div>
                                </div>
                            </div>
                        </div>
                    </div>`;
        } else {
            return `<div class="d-flex mb-3 ${isMine ? 'justify-content-end' : 'justify-content-start'}">
                        <div class="d-flex" style="max-width: 47%;">
                           ${!isMine ? userImage : ''}
                           <div style="max-width: 100%;">
                              <div class="card shadow-sm d-flex row ${isMine ? 'bg-primary text-white' : 'bg-white'}" style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap;">
                                 <div class="small">${msg.message}</div>
                                 <div class="small">${msgInfo}</div>
                              </div>
                           </div>
                         </div>
                     </div>`;
        }

    }).join("");
    const currrentHeight = displayMsg.scrollHeight - 250;
    displayMsg.insertAdjacentHTML("afterbegin", moreMsgHtml);
    displayMsg.scrollTop = currrentHeight;
}

function EmojisCategory(data, category, userId) {
    const emojiContainer = document.querySelector(category);
    data.forEach(item => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-light border-0 bg-transparent";
        button.textContent = item.emoji;
        button.dataset.emoji = item.emoji;
        button.dataset.userid = userId;
        button.setAttribute("data-action", "SelectedEmoji");

        emojiContainer.appendChild(button);
    });
}

function chatsDate(dateData) {
    if (!dateData || dateData === "2020-02-20T20:20:20") return "";

    const date = new Date(dateData);
    if (Number.isNaN(date.getTime())) return "";

    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return "now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;

    const weeks = Math.floor(days / 7);
    if (weeks < 5) return `${weeks}w`;

    const months = Math.floor(days / 30);
    if (months < 3) return `${months}mo`;

    const dateParts = new Intl.DateTimeFormat("en-ZA", {
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "Africa/Johannesburg"
    }).formatToParts(date);

    const monthOnly = dateParts.find(x => x.type === "month").value;
    const dayOnly = dateParts.find(x => x.type === "day").value;
    const hoursOnly = dateParts.find(x => x.type === "hour").value;
    const minutesOnly = dateParts.find(x => x.type === "minute").value;
    const period = hoursOnly >= 12 ? "PM" : "AM";
    return `${monthOnly} ${dayOnly} at ${hoursOnly}:${minutesOnly} ${period}`;
}

function DateProcessing(dateInfo) {
    if (!dateInfo || dateInfo === "2/20/2020 8:20:20 PM") return "";

    const match = dateInfo.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2}) (AM|PM)$/i);
    if (!match) return "";

    const [, month, day, year, hour, minute, second, period] = match;
    let hours = Number(hour) % 12;
    if (period.toUpperCase() === "PM") hours += 12;
    const timestamp = Date.UTC(Number(year), Number(month) - 1, Number(day), hours, Number(minute), Number(second));

    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 0) return "now";
    if (seconds < 60) return "now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    const hoursAgo = Math.floor(minutes / 60);
    if (hoursAgo < 24) return `${hoursAgo}h`;

    const days = Math.floor(hoursAgo / 24);
    if (days < 7) return `${days}d`;

    const weeks = Math.floor(days / 7);
    if (weeks < 5) return `${weeks}w`;

    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo`;

    const years = Math.floor(days / 365);
    return `${years}y`;
}

function moreContactsDate(dateData)
{    
    if (!dateData || dateData === "2020-02-20T20:20:20") return "";

    const date = new Date(dateData);
    if (Number.isNaN(date.getTime())) return "";

    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return "now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;

    const weeks = Math.floor(days / 7);
    if (weeks < 5) return `${weeks}w`;

    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo`;

    const years = Math.floor(days / 365);
    return `${years}y`;
}

connection.on("TypingMessage", (userId) => {
    const textInput = document.getElementById(`messageInput-${userId}`);
    if (textInput) {
        textInput.placeholder = "Typing.....";
        textInput.classList.add("blinker");

        let isActive = true;
        setInterval(() => {
            if (!isActive) return;
            textInput.placeholder = "Type a message...";
            textInput.classList.remove("blinker");
            isActive = false;
        }, 8000);
    }
});

connection.on("MessageConfirmation", (ToUserId, isLiveChat) => {
    const checkIcon = document.getElementById(`msgCheckIcon-${randomNumber}`);
    checkIcon.classList.remove("bi-check");
    checkIcon.classList.add("bi-check-all");

    const contactCheckIcon = document.getElementById(`newContactCheckIcon-${ToUserId}`)
    contactCheckIcon.classList.remove("bi-check");
    contactCheckIcon.classList.add("bi-check-all");

    if (isLiveChat)
    {
        checkIcon.classList.remove("text-white");
        checkIcon.style.color = `#00FFFF`;

        contactCheckIcon.classList.remove("text-success");
        contactCheckIcon.classList.add("text-primary");
    }
});

connection.on("ReceiveMessage", async (fromUser, Message, userId, ProfilePic, lastName) => {
    const justRNow = new Date();
    const liveTimeRandomNum = Math.floor(Math.random() * 250) + 1;
    const parent = document.getElementById("contactUsers");
    const contact = document.getElementById(`contactId-${userId}`);
    parent.prepend(contact);

    const unreadMsgIcon = document.getElementById(`unreadMsgIcon-${userId}`);
    const unreadMsgXIcon = document.getElementById(`unreadMsgXIcon-${userId}`);
    if (unreadMsgIcon) {
        unreadMsgIcon.innerHTML = Number(unreadMsgIcon.innerHTML) + 1;
    }else if (unreadMsgXIcon) {
        unreadMsgXIcon.innerHTML = Number(unreadMsgXIcon.innerHTML) + 1;
    }else {
        document.getElementById(`messageInfo-${userId}`).innerHTML =
          `<div id="unreadMsgXIcon-${userId}" class="avatar rounded-circle bg-primary text-white small align-items-center justify-content-center flex-shrink-0" style="width: 17px; height: 17px;">1</div>`;
    }    

    document.getElementById(`message-${userId}`).innerHTML =
       `<small class="text-muted text-truncate" data-action="DisplayChat" data-userid="${userId}" data-contactname="${fromUser}" data-lastname="${lastName}" data-picture="${ProfilePic}">
             ${Message}
        </small>
       <small class="text-muted flex-shrink-0 receivedNow-${liveTimeRandomNum}" data-action="DisplayChat" data-userid="${userId}" data-contactname="${fromUser}" data-lastname="${lastName}" data-picture="${ProfilePic}" style="white-space: nowrap; margin-left: 8px;">now</small>`;

    if (activeChat === userId)
    {
        const liveMsgDisplay = document.getElementById("messagesContainer");
        document.addEventListener("click", function (e) {
            if (unreadMsgIcon) { unreadMsgIcon.classList.add("d-none"); unreadMsgIcon.textContent = 0; };
            if (unreadMsgXIcon) { unreadMsgXIcon.classList.add("d-none"); unreadMsgXIcon.textContent = 0 };

            document.getElementById(`messageInfo-${userId}`).innerHTML =
              `<small class="text-muted flex-shrink-0 receivedNow-${liveTimeRandomNum}" data-time="${justRNow}" data-action="DisplayChat" data-userid="${userId}" data-contactname="${fromUser}" data-lastname="${lastName}" data-picture="${ProfilePic}" style="white-space: nowrap; margin-left: 8px;">${moreContactsDate(justRNow)}</small>`;

            document.getElementById(`message-${userId}`).innerHTML =
              `<small class="text-muted text-truncate" data-action="DisplayChat" data-userid="${userId}" data-contactname="${fromUser}" data-lastname="${lastName}" data-picture="${ProfilePic}">
                   ${Message}
               </small>`;
        });

        await fetch(`ConvertMessageToSeen?userId=${userId}`, { method: "POST" });

        const liveMsgInfo = `<div class="d-flex justify-content-end small text-muted no-word-break receivedNow-${liveTimeRandomNum}"  id="newTime-${userId}">now</div>`;

        const liveShortMsgInfo = `<div class="justify-content-end mt-1">
                                     <small class="receivedNow-${liveTimeRandomNum}" id="newTime-${userId}">now</small>
                                  </div>`;

        liveMsgDisplay.insertAdjacentHTML("beforeend", `<div class="d-flex justify-content-start mb-3">
                                                            <div class="d-flex align-items-end" style="max-width:47%;">
                                                                ${ProfilePic ? `<img src="${ProfilePic}" class="rounded-circle me-3 clickable" style="width: 32px; height: 32px; object-fit: cover;" data-action="ViewContactProfile" data-id="${userId}" />`
                                                                            : `<div class='avatar rounded-circle bg-primary me-3 text-white d-flex align-items-center justify-content-center clickable' 
                                                                                 data-action="ViewContactProfile" data-id="${userId}" style='width: 32px; height: 32px;'>
                                                                                      ${fromUser.charAt(0).toUpperCase()}
                                                                               </div>`
                                                                 }
                                                                 <div max-width:100%;">
                                                                     ${Message.length < 10 ? `<div class="card shadow-sm row bg-white">
                                                                                                  <div class="small d-flex gap-1">${Message + liveShortMsgInfo}</div>
                                                                                              </div>`
                                                                                           : `<div class="card shadow-sm d-flex row bg-white" style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap;">
                                                                                                 <div class="small">${Message}</div>
                                                                                                 <div class="small">${liveMsgInfo}</div>
                                                                                              </div>`
                                                                     }                                                                                                                                           
                                                                 </div>
                                                              </div>
                                                            </div>`);
        liveMsgDisplay.scrollTop = liveMsgDisplay.scrollHeight;
    }

    setInterval(() => {
        document.querySelectorAll(`.receivedNow-${liveTimeRandomNum}`).forEach(e => {
            e.textContent = chatsDate(justRNow);           
        });

        const contactTime = document.querySelector(`newContactTime-${userId}`)
        if (contactTime) contactTime.textContent = moreContactsDate(justRNow);
    }, 61_000);

});
