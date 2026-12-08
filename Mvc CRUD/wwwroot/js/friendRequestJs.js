import { friendRequestApi } from '/js/API/FriendRequestApiCalls.js';

let currentPage = 1;
let pageSize = 5;
let totalPage = modelData.totalPages;
const currentUserName = modelData.userName;
let selectedTab = "";
let minimizedMsgCard = false;


toastr.options = {
    "closeButton": true,
    "progressBar": false,
    "positionClass": "toast-top-center",
    "timeOut": "3000"
};

document.addEventListener('DOMContentLoaded', () => {
    const profile = document.querySelectorAll('#viewProfile');
    profile.forEach(element => {
        element.addEventListener("click", (e) => {
            const userId = e.target.dataset.id;
            window.location.href = `ExternalUserProfile?userId=${userId}`;
        });
    });

    document.getElementById('pageSize').addEventListener('change', handlePageSizeChange);

    const tabElements = document.querySelectorAll('button[data-bs-toggle="tab"]');
    tabElements.forEach(tab => {
        tab.addEventListener('shown.bs.tab', function (event) {
            const activeTabId = event.target.id;

            if (activeTabId === "friend-tab") {
                selectedTab = "friend";
                currentPage = 1;
                pageSize = 5;
                document.getElementById("pageSize").value = 5;
                loadFriends(pageSize, currentPage);
            } else if (activeTabId === "request-tab") {
                selectedTab = "request";
                currentPage = 1;
                pageSize = 5;
                document.getElementById("pageSize").value = 5;
                loadFriendRequest(pageSize, currentPage);
            } else {
                selectedTab = "sentRequest";
                currentPage = 1;
                pageSize = 5;
                document.getElementById("pageSize").value = 5;
                loadSentRequest(pageSize, currentPage);
            }
        });
    });

    switch (selectedTab) {
        case 'friend':
            loadFriends(pageSize, currentPage);
            break;
        case 'request':
            loadFriendRequest(pageSize, currentPage);
            break;
        case 'sentRequest':
            loadSentRequest(pageSize, currentPage);
            break;
        default:
            defaultLoad();
    }

});

/************************************************All potential Friends/Requesting *****************************/

async function defaultLoad()
{
    document.getElementById("loadingSpinner").classList.add("d-none");
    paginate(totalPage);
}

async function loadFriends(size, pageNumber) {
    const loadSpinner = document.getElementById("loadingSpinner");
    loadSpinner.classList.remove("d-none");
    try {
        const result = await friendRequestApi.getAllPotentialFriends(size, pageNumber);
        if (result.error) {
            loadSpinner.classList.add("d-none");
            paginate(0);
            return document.getElementById('friend').innerHTML = `
                <div class="container mb-1 mt-1">
                    <div class="text-center">
                        <div class="display-1 text-muted mb-1">
                            <i class="bi bi-exclamation-triangle text-danger"></i>
                        </div>
                        <h6 class="mb-1">Technical Isssue!<br />We currently attending to the issue...</h6>
                        <p class="text-muted mb-4">Please refresh or try again later...</p>
                        <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                            <i class="bi bi-plus-circle me-2"></i>Refresh
                        </button>
                    </div>
                </div> `;
        }
        renderFriends(result.data);
        paginate(result.totalPages);
    } catch (error) {
        paginate(0);
        document.getElementById('friend').innerHTML = `
            <div class="container mb-1 mt-1">
                <div class="text-center">
                    <div class="display-1 text-muted mb-1">
                        <i class="bi bi-exclamation-triangle text-danger"></i>
                    </div>
                    <h6 class="mb-1">Technical Isssue!<br />We currently attending to the issue...</h6>
                    <p class="text-muted mb-4">Please refresh or try again later...</p>
                    <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                        <i class="bi bi-plus-circle me-2"></i>Refresh
                    </button>
                </div>
            </div>`;
    }
    loadSpinner.classList.add("d-none");
}

function renderFriends(friends) {
    const container = document.getElementById('friend');
    container.innerHTML = "";
    container.classList.remove("d-none");
    container.innerHTML = '';
    if (!friends || friends.length === 0) return container.innerHTML = `<div class="alert alert-info text-center w-100">No friends found.</div>`;

    const card = document.createElement('div');
    card.className = 'card friend-card w-100 p-3';
    const div = document.createElement('div');
    div.className = 'd-flex flex-column align-items-center gap-2';
    friends.forEach(friend => {
        div.innerHTML += `
        <div class="card h-card w-100 shadow-sm border-0 p-3" id="row-${friend.id}">
            <div class="d-flex align-items-center justify-content-between flex-wrap">
                <div class="d-flex">
                    ${friend.userProfilePicUrl ? `<img src="${friend.userProfilePicUrl}" id="viewProfile" data-id="${friend.userId}" class="rounded-circle me-1 clickable friend-request-pic"
                                                        style="width: 50px; height: 50px; object-fit: cover; cursor : pointer" />`
                                                : ` <div id="viewProfile" data-id="${friend.userId}" class="rounded-circle bg-primary text-white d-flex clickable fw-semibold align-items-center justify-content-center me-1"
                                                        style="width:50px; height:50px; font-size:1.5rem;">
                                                        ${(friend.userName).charAt(0).toUpperCase()}
                                                    </div>`
                    }                           
                    <div class="col">
                        <div class="fw-bold">${friend.userName.charAt(0).toUpperCase() + friend.userName.slice(1) + " " + friend.lastName.charAt(0).toUpperCase() + friend.lastName.slice(1) ?? '?'}</div>
                        <div class="mb-0"> <small class="text-muted">1.3k followers</small> </div>
                        <div> <small class="text-muted">3 Mutual Friends</small> </div>
                    </div>
                </div>

                <div class="d-flex gap-2">
                        <button type="submit" id="sendBtn-${friend.id}" class="btn btn-primary px-3" 
                            data-action="SendFriendRequest"
                            data-userinfo='{"userid": "${friend.userId}", "username": "${friend.userName}", "lastname": "${friend.lastName}", "profilepic": "${friend.userProfilePicUrl}", "id": ${friend.id}, "email": "${friend.email}" }'>
                            <i class="fa-solid fa-user-plus me-1"></i>Add Friend
                        </button>
                         
                        <button id="removeBtn-${friend.id}" type="submit" class="btn btn-outline-danger px-3"
                            data-action="RemoveUser"
                            data-id="${friend.id}"
                            data-userid="${friend.userId}"
                            data-username="${friend.userName}">
                            <i class="fa-solid fa-user-minus me-1"></i>Remove
                        </button>
                </div>
            </div>
        </div>`;
        card.appendChild(div);
        container.appendChild(card);
    });

    const viewProfile = document.querySelectorAll('#viewProfile');
    viewProfile.forEach(element => {
        element.addEventListener("click", (e) => {
            const userId = e.target.dataset.id;
            window.location.href = `ExternalUserProfile?userId=${userId}`;
        });
    });

}


/**************************************************Recieved Requests *******************************************/
async function loadFriendRequest(size, pageNumber) {
    const loadSpinner = document.getElementById("loadingSpinner");
    loadSpinner.classList.remove("d-none");
    try {
        const result = await friendRequestApi.getRecievedRequest(size, pageNumber);
        if (result.error) {
            loadSpinner.classList.add("d-none");
            paginate(0);
            return document.getElementById('request').innerHTML = `
                <div class="container mb-1 mt-1">
                    <div class="text-center">
                        <div class="display-1 text-muted mb-1">
                            <i class="bi bi-exclamation-triangle text-danger"></i>
                        </div>
                        <h6 class="mb-1">Technical Isssue!<br />We currently attending to the issue...</h6>
                        <p class="text-muted mb-4">Please refresh or try again later... </p>
                        <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                            <i class="bi bi-plus-circle me-2"></i>Refresh
                        </button>
                    </div>
                 </div> `;
        }
        renderReceivedFriendRequests(result.data);
        paginate(result.totalPages);
    } catch (error) {
        paginate(0);
        document.getElementById('request').innerHTML = `
            <div class="container mb-1 mt-1">
                <div class="text-center">
                    <div class="display-1 text-muted mb-1">
                        <i class="bi bi-exclamation-triangle text-danger"></i>
                    </div>
                    <h6 class="mb-1">Technical Isssue!<br />We currently attending to the issue...</h6>
                    <p class="text-muted mb-4">Please refresh or try again later... </p>
                    <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                        <i class="bi bi-plus-circle me-2"></i>Refresh
                    </button>
                </div>
            </div>`;
    }
    loadSpinner.classList.add("d-none");
}

function renderReceivedFriendRequests(friends) {
    const container = document.getElementById('request');
    container.innerHTML = '';
    if (!friends || friends.length === 0) return container.innerHTML = `<div class="alert alert-info text-center w-100">You have no pending friend request.</div>`;

    const card = document.createElement('div');
    card.className = 'card friend-card w-100 p-3';
    const div = document.createElement('div');
    div.id = 'receivedFriendRequestContainer';
    div.className = 'd-flex flex-column align-items-center gap-3';
    friends.forEach(friend => {
        div.innerHTML += `                   
        <div id="row-${friend.id}" class="card h-card w-100 shadow-sm border-0 p-3">
            <div class="d-flex align-items-center justify-content-between flex-wrap" id="friendRecord">
                <div class="d-flex">
                    ${friend.profilePicUrl ? `<img src="${friend.profilePicUrl}" id="viewProfile" data-id="${friend.userId}" class="rounded-circle clickable me-1 friend-request-pic"
                                                    style="width: 50px; height: 50px; object-fit: cover; cursor : pointer" />`
                                            : `<div id="viewProfile" data-id="${friend.userId}" class="rounded-circle bg-primary text-white d-flex clickable fw-semibold align-items-center justify-content-center me-1"
                                                    style="width:50px; height:50px; font-size:1.5rem;">
                                                    ${(friend.userName).charAt(0).toUpperCase()}
                                                </div>`
                    }
                    <div>
                        <h6 class="fw-bold mb-1">${friend.userName.charAt(0).toUpperCase() + friend.userName.slice(1) + " " + friend.lastName.charAt(0).toUpperCase() + friend.lastName.slice(1) ?? '?'}</h6>
                        <small class="text-muted">1.3k followers</small><br />
                        <small class="text-muted">3 Mutual Friends</small>
                    </div>
                </div>
                <div class="d-flex gap-2">
                    <button id="requestBtn-${friend.id}" type="submit" class="btn btn-primary px-3" 
                        data-action="AcceptFriendRequest"
                        data-id="${friend.id}"
                        data-userid="${friend.userId}"
                        data-username="${friend.userName}"
                        data-lastname="${friend.lastName}"
                        data-picture="${friend.profilePicUrl}">
                        <i class="fa-solid fa-user-plus me-1"></i>Accept Request
                    </button>
                    <button id ="rejectRequestBtn-${friend.id}" type="submit" class="btn btn-outline-danger px-3" 
                        data-action="RejectRecievedRequest"
                        data-id="${friend.id}"
                        data-userid="${friend.userId}"
                        data-lastname="${friend.lastName}"
                        data-picture="${friend.profilePicUrl}">
                        <i class="fa-solid fa-user-minus me-1"></i>Reject Request
                    </button>
                </div>
             </div>
           <div/>
        </div>`;
        card.appendChild(div);
        container.appendChild(card);
    });

    const profileView = document.querySelectorAll('#viewProfile');
    profileView.forEach(element => {
        element.addEventListener("click", (e) => {
            const userId = e.target.dataset.id;
            window.location.href = `ExternalUserProfile?userId=${userId}`;
        });
    });

}


/* ************************************************Sent Requests ***********************************************/
async function loadSentRequest(size, pageNumber) {
    const loadSpinner = document.getElementById("loadingSpinner");
    loadSpinner.classList.remove("d-none");
    try {
        const result = await friendRequestApi.getSentFriendRequest(size, pageNumber);
        if (result.error) {
            loadSpinner.classList.add("d-none");
            paginate(0);
            return document.getElementById('sentReq').innerHTML = `
                <div class="container mb-1 mt-1">
                    <div class="text-center">
                        <div class="display-1 text-muted mb-1">
                            <i class="bi bi-exclamation-triangle text-danger"></i>
                        </div>
                        <h6 class="mb-1">Technical Isssue!<br />We currently attending to the issue...</h6>
                        <p class="text-muted mb-4">Please refresh or try again later... </p>
                        <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                            <i class="bi bi-plus-circle me-2"></i>Refresh
                        </button>
                    </div>
                 </div> `;
        }
        renderSentRequests(result.data);
        paginate(result.totalPages);
    } catch (error) {
        paginate(0);
        document.getElementById('sentReq').innerHTML = `
            <div class="container mb-1 mt-1">
                <div class="text-center">
                    <div class="display-1 text-muted mb-1">
                        <i class="bi bi-exclamation-triangle text-danger"></i>
                    </div>
                    <h6 class="mb-1">Technical Isssue!<br />We currently attending to the issue...</h6>
                    <p class="text-muted mb-4">Please refresh or try again later... </p>
                    <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                        <i class="bi bi-plus-circle me-2"></i>Refresh
                    </button>
                </div>
             </div>`;
    }
    loadSpinner.classList.add("d-none");
}

function renderSentRequests(friends) {
    const container = document.getElementById('sentReq');
    container.innerHTML = '';
    if (!friends || friends.length === 0) return container.innerHTML = `<div class="alert alert-info text-center w-100">You have no pending sent friend request.</div>`;

    const card = document.createElement('div');
    card.className = 'card friend-card w-100 p-3';
    const div = document.createElement('div');
    div.className = 'd-flex flex-column align-items-center gap-3';
    friends.forEach(friend => {
        div.innerHTML += `
        <div class="card w-100 h-card shadow-sm border-0 p-3" id="row-${friend.id}">
            <div class="d-flex align-items-center justify-content-between flex-wrap">
                <div class="d-flex">
                    ${friend.toUser_ProfilePicUrl ? `<img src="${friend.toUser_ProfilePicUrl}" id="viewProfile" data-id="${friend.toUserId}" class="rounded-circle me-1 clickable friend-request-pic"                                                        style="width: 50px; height: 50px; object-fit: cover; cursor : pointer" />`
                                                    : `<div id="viewProfile" data-id="${friend.toUserId}" class="rounded-circle bg-primary text-white d-flex clickable fw-semibold align-items-center justify-content-center me-1"
                                                        style="width:50px; height:50px; font-size:1.5rem;"> ${(friend.toUserName).charAt(0).toUpperCase()}
                                                        </div>`
                    }
                    <div>
                        <h6 class="fw-bold mb-1">${friend.toUserName.charAt(0).toUpperCase() + friend.toUserName.slice(1) + " " + friend.toUser_LastName.charAt(0).toUpperCase() + friend.toUser_LastName.slice(1) ?? '?'}</h6>
                        <small class="text-muted">1.3k followers</small><br />
                        <small class="text-muted">3 Mutual Friends</small>
                    </div>
                </div>

                <div class="d-flex gap-2">
                    <button id="cancelRequestBtn-${friend.id}" type="submit" class="btn btn-primary px-3" 
                        data-action="CancelSentRequest"
                        data-id="${friend.id}"
                        data-userid="${friend.toUserId}">
                        <i class="fa-solid fa-user-plus me-1"></i>Cancel Request
                    </button>
                    <button type="button" data-action="SendMessage" data-userid="${friend.toUserId}" data-id="${friend.id}" class="btn btn-light text-primary text-bold px-4 rounded-pill p-2"> 
                            <i class="bi bi-send"></i> Message
                    </button>

                    <div class="send-msg-menu position-fixed bottom-0 end-0 d-none" id="sendMessageMenu-${friend.id}">
                        <div class="input group">
                            <div class="card shadow-sm border-0 gap-0">
                                <div class="position-relative">
                                    <div class="position-absolute end-0">
                                        <i class="bi bi-dash-lg clickable" id="minimizeMsgPopUp" data-action="MinimizeMessages" data-id="${friend.id}"></i>
                                        <i class="bi bi-x-lg m-1 clickable" id="closeMsgPopUp" data-action="CloseMessages" data-id="${friend.id}"></i>
                                    </div>
                                </div>
                                <div class="card-body clickable" data-action="ExitMinimizedMsg" data-id="${friend.id}">
                                    <div class="d-flex align-items-center mb-2" data-action="ExitMinimizedMsg" data-id="${friend.id}">
                                        ${friend.toUser_ProfilePicUrl ? `<img src="${friend.toUser_ProfilePicUrl}" class="rounded-circle" style="width:45px; height:45px; object-fit: cover; cursor : pointer" />`
                                                                        : ` <div class='avatar rounded-circle bg-primary text-white d-flex align-items-center justify-content-center'
                                                                                style='width:45px; height:45px; font-size: 17px; font-weight: bold;'> ${(friend.toUserName).charAt(0).toUpperCase()}
                                                                            </div>`
                                            }
                                        <div class="col ms-1">
                                            <h6 class="mb-0 fw-bold">
                                                ${friend.toUserName.charAt(0).toUpperCase() + friend.toUserName.slice(1) + " " + friend.toUser_LastName.charAt(0).toUpperCase() + friend.toUser_LastName.slice(1) ?? '?'} <i class="bi bi-globe text-muted"></i>
                                            </h6>
                                        </div>
                                    </div>
                                </div>
                                </div>
                                </div>
                                <hr class="dropdown-divider mb-2 mt-2">
                                <div class="px-2">
                                    <div id="messagesContainer" class="flex-grow-1 overflow-auto bg-light mb-3" style="height: 337px">
                                        <div class="mt-5" id="messageContent-${friend.id}"></div>
                                    </div>
                                    <form class="mt-auto input-group" data-action="SendMessageForm" action="SendMessage" method="post" data-id="${friend.id}" enctype="multipart/form-data">
                                        ${friend.profilePicUrl ? `<img src="${friend.profilePicUrl}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                                                            : `<div class="avatar rounded-circle me-2 bg-primary text-white ms-1" style="width: 36px; height: 36px;">
                                                                    ${(friend.userName).charAt(0).toUpperCase()}
                                                                </div>`
                                        }                                       
                                        <input type="hidden" name="ToUserName" value="${friend.toUserName}" />
                                        <input type="hidden" name="ToUserId" value="${friend.toUserId}" />
                                        <input type="hidden" name="ToLastName" value="${friend.toUser_LastName}" />
                                        <input type="hidden" name="ToUserProfilePicUrl" value="${friend.toUser_ProfilePicUrl}" />
                                        <textarea name="Message" data-action="SendMessageInput" 
                                            data-id="${friend.id}" id="sendMsgInput-${friend.id}" class="form-control form-control-sm rounded-pill"  placeholder="Write a message..." autocomplete="off"
                                            style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                        <button type="submit" id="sendMsgBtn-${friend.id}" class="btn btn-primary d-none btn-sm rounded-pill ms-2 px-3">
                                              <i class="bi bi-send"></i>
                                        </button>
                                    </form>
                            </div>
                        </div>
                </div>
            </div>
        </div>`;
        card.appendChild(div);
        container.appendChild(card);
    });

    const userProfile = document.querySelectorAll('#viewProfile');
    userProfile.forEach(element => {
        element.addEventListener("click", (e) => {
            const userId = e.target.dataset.id;
            window.location.href = `ExternalUserProfile?userId=${userId}`;
        });
    });

}

const clickEventListeners =
{
    async SendFriendRequest(e) {
        const info = JSON.parse(e.target.dataset.userinfo);
        const btn = document.getElementById("sendBtn-" + info.id);
        const removebtn = document.getElementById("removeBtn-" + info.id);
        btn.disabled = true;
        let profilePic = "";
        let friendEmail = "";
        if (info.profilepic != "null") profilePic = info.profilepic;
        if (info.email != "null") friendEmail = info.email
        try {
            const res = await friendRequestApi.sendfriendRequest(info.userid, info.username, info.lastname, profilePic, friendEmail);
            if (res.success) {
                toastr.success("Friend Request SuccessFully Sent.")
                removebtn.disabled = true;
            } else {
                btn.disabled = false;
                toastr.error(res.message);
            }
        } catch (error) {
            btn.disabled = false;
            toastr.error("Failed to send a friend request, please try again later.");
        }
    },

    async AcceptFriendRequest(e) {
        const id = e.target.dataset.id;
        const userid = e.target.dataset.userid;
        const username = e.target.dataset.username;
        const lastname = e.target.dataset.lastname;
        const profilePic = e.target.dataset.picture;
        const btn = document.getElementById("requestBtn-" + id);
        btn.disabled = true;
        try {
            const result = await friendRequestApi.acceptFriendRequest(userid, username, lastname, profilePic);
            if (result.success) {
                toastr.success("Friend Request Accepted.");

                const row = document.getElementById("row-" + id);
                if (row) row.remove();

                const container = document.getElementById('friendRecord');
                if (!container) {
                    const display = document.getElementById('request');
                    display.innerHTML = "";
                    display.innerHTML = `<div class="alert alert-info text-center w-100">You have no pending friend request.</div>`;
                }

            } else {
                btn.disabled = false;
                toastr.error("Failed to accept friend request");
            }
        } catch (error) {
            btn.disabled = false;
            toastr.error("Failed to accept friend Request, Please try again later");
        }
    },

    async RejectRecievedRequest(e) {
        const id = e.target.dataset.id;
        const userId = e.target.dataset.userid;
        const rejectButton = document.getElementById("rejectRequestBtn-" + id);
        if (!rejectButton) return;
        rejectButton.disabled = true;
        try {
            const result = await friendRequestApi.rejectRecievedRequest(userId);
            if (result.success) {
                toastr.success("Successfully Rejected");

                const row = document.getElementById("row-" + id);
                if (row) row.remove();

                const container = document.getElementById('friendRecord');
                if (!container) {
                    const display = document.getElementById('request');
                    display.innerHTML = "";
                    display.innerHTML = `<div class="alert alert-info text-center w-100">You have no pending friend request.</div>`;
                }
            } else {
                toastr.error("Failed to cancel friend Request");
                rejectButton.disabled = false;
            }

        } catch (error) {
            toastr.error("Failed to cancel friend Request, Please try again later.");
            rejectButton.disabled = false;
        }
    },

    async CancelSentRequest(e) {
        const id = e.target.dataset.id;
        const friendId = e.target.dataset.userid;
        const cancelBtn = document.getElementById("cancelRequestBtn-" + id);
        if (!cancelBtn) return;
        cancelBtn.disabled = true;
        try {
            const result = await friendRequestApi.cancelSentRequest(friendId);
            if (result.success) {
                toastr.success("Successfully Cancelled");
                const row = document.getElementById("row-" + id);
                if (row) row.remove();
                const container = document.getElementById('sentReq');
                if (container.textContent === " ")
                    container.innerHTML = `<div class="alert alert-info text-center w-100">You have no pending sent friend request.</div>`;
            } else {
                toastr.error("Failed to cancel sent friend Request");
                cancelBtn.disabled = false;
            }
        } catch (error) {
            toastr.error("Failed to cancel sent friend Request, Please try again later.");
            cancelBtn.disabled = false;
        }
    },

    async RemoveUser(e) {
        try {
            const id = e.target.dataset.id;
            const userId = e.target.dataset.userid;
            const userName = e.target.dataset.username;

            const res = await friendRequestApi.removeUser(userId, userName);
            if (res.success) {
                toastr.success("SuccessFully Removed User");
                document.getElementById(`row-${id}`).remove();
            } else {
                toastr.error("Failed to remove user");
            }
        } catch (error) {
            toastr.error("Failed to remove user, Please try again later.");
        }
    },

    async SendMessage(e) {
        e.stopPropagation();
        const id = e.target.dataset.id;
        const userId = e.target.dataset.userid;
        document.getElementById(`row-${id}`).classList.remove("h-card");
        const menu = document.getElementById(`sendMessageMenu-${id}`);
        menu.classList.contains("d-none") ? menu.classList.remove("d-none") : menu.classList.add("d-none");
        const input = document.getElementById(`sendMsgInput-${id}`);
        input.focus();

        try {
            fetch(`ExternalUsersMessages?userId=${encodeURIComponent(userId)}&pageSize=${pageSize}&pageNumber=${currentPage}`, { method: "GET", headers: { "X-Requested-With": "XMLHttpRequest" } })
                .then(response => {
                    return response.json();
                }).then(results => {
                    const res = results.data;
                    if (res.length === 0) {
                        return document.getElementById(`messageContent-${id}`).innerHTML = `<div class="text-center text-muted mt-5" id="noConvo-${id}">No conversations yet.</div>`;
                    }
                    const msgView = res.map(msg => {
                        const sentByMe = msg.userName === currentUserName;
                        return `<div class="d-flex ${sentByMe ? 'justify-content-end px-2' : ''}">
                                                ${sentByMe ? "" : `<div class='me-2 flex-shrink-0'>
                                                                        <div class='avatar rounded-circle bg-primary text-white d-flex align-items-center justify-content-center'
                                                                            style='width:40px; height:40px; min-width:40px; min-height:40px;'>
                                                                            ${msg.userName.charAt(0).toUpperCase()}
                                                                        </div>
                                                                    </div>` 
                                                }
                                                <div style="max-width:100%;">
                                                    <div class="card shadow-sm ${sentByMe ? 'bg-primary text-white' : 'bg-white'}"
                                                    style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap; max-width:100%;">
                                                    <div class="card-body p-2 small">${msg.message}</div>
                                                </div>
                                                <div class="small text-muted mt-1">
                                                    ${new Date(msg.sentOn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                                </div>
                                            </div>`;
                    }).join("");
                    document.getElementById(`messageContent-${id}`).innerHTML = msgView;
                });
        } catch (error) {
            document.getElementById(`messageContent-${id}`).innerHTML =
            `<div class="text-center">
                <p class="text-muted mb-2">Please refresh or try again later. </p>
                <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                    <i class="bi bi-plus-circle me-2"></i>Refresh
                </button>
             </div>`;
        }

        const btn = e.target;
        document.addEventListener("click", (e) => {
            if (!menu.contains(e.target) && !btn.contains(e.target)) {
                if (minimizedMsgCard) return;
                menu.classList.add("d-none");
            }
        });
    },

    CloseMessages(e) {
        const id = e.target.dataset.id;
        document.getElementById(`sendMessageMenu-${id}`).classList.add("d-none");
    },

    MinimizeMessages(e) {
        const id = e.target.dataset.id;
        document.getElementById(`sendMessageMenu-${id}`).style.height = "90px";
        minimizedMsgCard = true;
    },

    ExitMinimizedMsg(e) {
        const id = e.target.dataset.id;
        document.getElementById(`sendMessageMenu-${id}`).style.height = "500px";
        minimizedMsgCard = false;
    }

};

const inputEventListeners =
{
    SendMessageInput(e) {
        const id = e.target.dataset.id;
        const button = document.getElementById(`sendMsgBtn-${id}`);
        if (!button) return;
        button.classList.toggle("d-none", e.target.value.trim() === "");
        button.disabled = false;
    }
};


const formSubmission =
{
    async SendMessageForm(e) {
        e.preventDefault();
        const id = e.target.dataset.id;
        const form = e.target;
        const formData = new FormData(form);
        const message = formData.get("Message");
        const results = await fetch(form.action, { method: "POST", body: formData });
        const res = await results.json();
        if (res.success) {
            const displayer = document.getElementById(`messageContent-${id}`);
            displayer.insertAdjacentHTML("afterbegin", ` 
                <div class="d-flex justify-content-end px-2">                                                   
                    <div style="max-width:100%;">
                        <div class="card shadow-sm bg-primary text-white"
                            style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap; max-width:100%;">
                                <div class="card-body text-truncate p-2 small">${message}</div>
                        </div>
                        <div class="small text-muted mt-1">now</div>
                    </div>
                </div>`);
            document.getElementById(`sendMsgInput-${id}`).value = null;
            document.getElementById(`sendMsgBtn-${id}`).classList.toggle("d-none");
            document.getElementById(`noConvo-${id}`).style.display = "none";
        } else {
            toastr.error("Failed to send message");
        }
    }

}



document.addEventListener('click', async function (e) {
    const action = e.target.dataset.action;
    if (!action) return;
    const handler = clickEventListeners[action];
    if (handler) return handler(e);
});

document.addEventListener("input", e => {
    const action = e.target.dataset.action;
    if (!action) return;
    const handler = inputEventListeners[action];
    if (handler) return handler(e);
});

document.addEventListener("submit", async (e) => {
    const action = e.target.dataset.action;
    if (!action) return;
    const handler = formSubmission[action];
    if (handler) return handler(e);
});


function handlePageSizeChange() {
    pageSize = parseInt(this.value);
    currentPage = 1;
    switch (selectedTab) {
        case 'friend':
            loadFriends(pageSize, currentPage);
            break;
        case 'request':
            loadFriendRequest(pageSize, currentPage);
            break;
        case 'sentRequest':
            loadSentRequest(pageSize, currentPage);
            break;
        default:
            loadFriends(pageSize, currentPage);
    }
}

const container = document.getElementById('pagination');
function renderPagination(container, { currentPage, totalPages, onPageChange }) {
    container.innerHTML = '';
    if (!totalPages || totalPages <= 1) return;

    currentPage = Math.min(Math.max(currentPage, 1), totalPages);

    const createItem = (page, label, disabled, active) => {
        const li = document.createElement('li');
        li.className = `page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}`;
        li.innerHTML = `<a class="page-link clickable" >${label}</a>`;

        if (!disabled) {
            li.addEventListener('click', () => onPageChange(page));
        }
        return li;
    };

    function createEllipsis() {
        const li = document.createElement('li');
        li.className = "page-item disabled";
        li.innerHTML = `<span class="page-link">...</span>`;
        return li;
    }

    const isFirstPage = currentPage === 1;
    container.appendChild(createItem(isFirstPage ? 1 : currentPage - 1, '«', isFirstPage));

    const range = getPaginationRange(currentPage, totalPages);
    for (const item of range) {
        if (item === "Ellipsis") {
            container.appendChild(createEllipsis());
        } else {
            container.appendChild(createItem(item, item, false, item === currentPage));
        }
    }

    const isLastPage = currentPage === totalPages;
    container.appendChild(createItem(isLastPage ? totalPages : currentPage + 1, '»', isLastPage));
}


function getPaginationRange(currentPage, totalPages) {
    if (totalPages <= 0) return [];
    const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);

    if (totalPages <= 7) {
        return range(1, totalPages);
    }

    const leftSiblingIndex = Math.max(currentPage - 1, 1);
    const rightSiblingIndex = Math.min(currentPage + 1, totalPages);

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

    if (!shouldShowLeftDots && shouldShowRightDots) {
        return [...range(1, 5), "Ellipsis", totalPages];
    }

    if (shouldShowLeftDots && !shouldShowRightDots) {
        return [1, "Ellipsis", ...range(totalPages - 5 + 1, totalPages)];
    }

    return [1, "Ellipsis", ...range(leftSiblingIndex, rightSiblingIndex), "Ellipsis", totalPages];
}


function paginate(totalPages) {
    totalPages >= 1 ? document.getElementById('paginationInfo').innerHTML = ` Showing Page ${currentPage} of ${totalPages}`
        : document.getElementById('paginationInfo').innerHTML = "";
    renderPagination(container, {
        currentPage, totalPages, onPageChange: (page) => {
            currentPage = page;
            switch (selectedTab) {
                case 'friend':
                    loadFriends(pageSize, page);
                    break;
                case 'request':
                    loadFriendRequest(pageSize, page);
                    break;
                case 'sentRequest':
                    loadSentRequest(pageSize, page);
                    break;
                default:
                    loadFriends(pageSize, page);
            }
            paginate(totalPages);
        },
    });
}
