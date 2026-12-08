import { PostsApiRequest } from '/js/API/PostsApiCalls.js';

let currentPage = 1;
let pageSize = 5;
const loggedInUserName = modelData.userName;
const loggedInLastName = modelData.lastName;
const loggedInUserProfile = modelData.profilePicUrl;
const totalRecords = modelData.totalRecords;

document.addEventListener("DOMContentLoaded", function () {
    const profileView = document.querySelectorAll('#viewProfile');
    profileView.forEach(element => {
        element.addEventListener("click", (e) => {
            const userId = e.target.dataset.id;
            window.location.href = `Home/ExternalUserProfile/?userId=${userId}`;
        });
    });

    let triggerCounts = 2;
    let loadedRecords = 5;
    let Loading = false;
    const observer = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting || Loading) return;
        Loading = true;
        if (loadedRecords >= totalRecords) {
            observer.disconnect();
            Loading = false;
            return;
        }
        loadPosts(triggerCounts);
        triggerCounts++;
        loadedRecords += 5;
        Loading = false;
    });
    observer.observe(document.querySelector("#observer"));


    const eventListenerClickMethods =
    {
        ViewProfile() {
            window.location.href = `Home/UserProfile/redirectUrl`;
        },

        ViewExternalUser(e) {
            const userId = e.target.dataset.userid;
            window.location.href = `Home/ExternalUserProfile/?userId=${userId}`;
        },

        async Like(event) {
            const postId = event.target.dataset.id;
            const icon = event.target.querySelector("i");
            const likeStatus = icon?.classList.value ?? event?.target.classList.value;
            if (likeStatus === "bi-hand-thumbs-up") {
                var results = await fetch(`Home/LikePost?postId=${postId}`, { method: "POST" })
                if (results.status === 429) {
                    const retryTime = parseInt(results.headers.get("Retry-After")) || 15;
                    return rateLimitingError(retryTime);
                }
                var res = await results.json();
                if (res.success) {
                    (icon || event?.target)?.classList.remove("bi-hand-thumbs-up");
                    (icon || event?.target)?.classList.add("bi-hand-thumbs-up-fill");
                    (icon || event?.target)?.style.setProperty("color", "#0d6efd");
                    let totalLikesCount = document.getElementById(`totalLikes-${postId}`);
                    if (totalLikesCount) {
                        let likesCount = parseInt(totalLikesCount.textContent)
                        totalLikesCount.textContent = likesCount + 1;
                    } else {
                        let displayLikes = document.getElementById(`LikesContainer-${postId}`);
                        displayLikes.innerHTML = ` <span id="totalLikes-${postId}">1</span>  
                                                       <i class="bi bi-heart-fill text-danger me-1"></i>`;
                    }
                } else {
                    toastr.error("Failed to like");
                }
            } else {
                var result = await fetch(`Home/UnlikePost?postId=${postId}`, { method: "PUT" });
                if (result.status === 429) {
                    const retryTime = parseInt(result.headers.get("Retry-After")) || 15;
                    return rateLimitingError(retryTime);
                }
                var res = await result.json();
                if (res.success) {
                    (icon || event?.target)?.classList.remove("bi-hand-thumbs-up-fill");
                    (icon || event?.target)?.classList.add("bi-hand-thumbs-up");
                    let totalLikesCount = document.getElementById(`totalLikes-${postId}`);
                    if (totalLikesCount) {
                        let likesCount = parseInt(totalLikesCount.textContent)
                        totalLikesCount.textContent = likesCount - 1;
                        if (likesCount <= 1) {
                            let displayLikes = document.getElementById(`LikesContainer-${postId}`);
                            displayLikes.innerHTML = "";
                        }
                    }
                } else {
                    toastr.error("Failed to unlike");
                }
            }
        },

        Share(event) {
            const postId = event.target.dataset.id;
            console.log("Like post:", postId);
        },

        async CommentsToggle(event) {
            const postId = event.target.dataset.id;
            if (window.innerWidth <= 768 || window.matchMedia("(max-width: 768px)").matches || "ontouchstart" in window || navigator.maxTouchPoints > 0) {
                try {
                    const commentPopUp = document.getElementById(`commentsPopUp-${postId}`);
                    const hideBgContent = document.getElementById(`overlay-${postId}`);
                    commentPopUp.classList.add("show");
                    hideBgContent.style.opacity = "1";
                    hideBgContent.style.pointerEvents = "auto";
                    document.body.style.overflow = "hidden";

                    displayMobileComments(postId);
                    handleCommentsDrag(postId);
                } catch (error) {
                    document.getElementById(`displayMobileComments-${postId}`).innerHTML = `
                            <div class="text-center">
                                <i class="bi bi-exclamation-triangle text-danger"></i>
                                <h5>Failed to load more feeds.</h5>
                                <h6>Technical Issue!<br />We currently attending to the issue.</h6>
                                <p class="text-muted mb-2">Please refresh or try again later.</p>
                                <button class="btn btn-primary action-btn" onclick="window.location.reload();">
                                    <i class="bi bi-plus-circle me-2"></i>Refresh
                                </button>
                            </div>`;
                }
            } else {
                try {
                    const collapseElements = document.getElementById(`commentsContents-${postId}`);
                    if (collapseElements != null) {
                        const collapseInstances = new bootstrap.Collapse(collapseElements, { toggle: false })
                        const display = document.getElementById(`displayer-${postId}`);
                        var toggleStatus = display.classList.contains("show");
                        if (!toggleStatus) {
                            var result = await PostsApiRequest.getComments(postId, pageSize, currentPage);
                            const res = result.data;
                            const totalCommentsRecords = result.totalRecords;
                            displayComments(postId, res);

                            let triggerCommentsCounts = 2;
                            let loadedComments = 5;
                            let commentsLoading = false;
                            display.addEventListener("scroll", async () => {
                                const reachedBottom = display.scrollTop + display.clientHeight >= display.scrollHeight - 10;
                                if (reachedBottom && !commentsLoading && loadedComments <= totalCommentsRecords) {
                                    commentsLoading = true;
                                    loadMoreComments(postId, triggerCommentsCounts);
                                    triggerCommentsCounts++;
                                    loadedComments += 5;
                                }
                                if (!reachedBottom) commentsLoading = false;
                            });
                        } else {
                            display.classList.remove("show");
                        }
                        collapseInstances.toggle();
                        document.getElementById(`commentInput-${postId}`).focus();
                    }
                } catch (error) {
                    const collapseElements = document.getElementById(`commentsContents-${postId}`);
                    if (collapseElements != null) {
                        const collapseInstances = new bootstrap.Collapse(collapseElements, { toggle: false })
                        const display = document.getElementById(`displayer-${postId}`);
                        var toggleStatus = display.classList.contains("show");
                        if (!toggleStatus) {
                            document.getElementById(`displayer-${postId}`).innerHTML = `
                                            <div class="text-center">
                                                    <i class="bi bi-exclamation-triangle fs-1 text-danger"></i>
                                                    <h5>Failed to comments.</h5>
                                                    <h6>Technical Issue!<br />We currently attending to the issue.</h6>
                                                    <p class="text-muted mb-2">Please refresh or try again later. </p>
                                                    <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                                                        <i class="bi bi-plus-circle me-2"></i>Refresh
                                                    </button>
                                                </div>`;
                        } else {
                            display.classList.remove("show");
                        }
                        collapseInstances.toggle();
                    }
                }
            }
        },

        ToggleCreatePostCard(e) {
            document.getElementById("createPostOverlay").classList.toggle("d-none", false);
            document.body.classList.add("no-scroll");
        },

        PostColourBtn(e) {
            document.getElementById("colourButton").classList.toggle("d-none", false);
            e.target.style.display = "none";
            document.getElementById("labelImageInput").style.display = 'none';
            document.getElementById("hideShownColourBtn").style.display = "block";
        },

        SelectedPostBgColour(e) {
            const color = e.target.dataset.colour;
            var textarea = document.getElementById("textAreaBackground");
            var currentBgColor = textarea.style.backgroundColor;
            if (currentBgColor === color || currentBgColor.trim() === color) {
                textarea.style.backgroundColor = "";
                document.getElementById("selectedColor").value = "";
                textarea.style.color = 'black';
            } else {
                textarea.style.backgroundColor = color;
                textarea.style.color = 'white';
                if (color === 'white')
                    textarea.style.color = 'grey';
                document.getElementById("selectedColor").value = color;
            }
        },

        ToggleClosePostCard(e) {
            document.getElementById("createPostOverlay").classList.toggle("d-none", true);
            document.body.classList.remove("no-scroll");
        },

        CancelPostForm() {
            document.getElementById("postForm").reset();
            document.getElementById("imagePreviewContainer").style.display = "none";
            document.getElementById("textAreaBackground").style.backgroundColor = "";
            document.getElementById("selectedColor").value = "";
            document.getElementById("mainButton").style.display = "block";
            document.getElementById("colourButton").classList.toggle("d-none", true);
            document.getElementById("labelImageInput").style.display = 'block';
            document.getElementById("textAreaBackground").style.color = 'black';
            document.getElementById("createPostOverlay").classList.toggle("d-none", true);
            document.body.classList.remove("no-scroll");
        },

        HideColours(e) {
            document.getElementById("colourButton").classList.toggle("d-none", true);
            e.target.style.display = "none";
            document.getElementById("mainButton").style.display = "block";
            const selectedColourExist = document.getElementById("selectedColor").value;
            if (selectedColourExist === "") {
                const imageInput = document.getElementById("labelImageInput");
                imageInput.style.display = 'block';
            }

        },

        ToggleDropDownMenu(event) {
            const id = event.target.dataset.id;
            const menu = document.getElementById(`dropDownMenu-${id}`);
            if (menu.style.display === 'block') {
                menu.style.display = 'none';
            } else {
                menu.style.display = 'block';
            }

            document.addEventListener("click", function (e) {
                const dropdown = document.querySelector(`[id^="dropdown-${id}"]`);
                const menu = document.getElementById(`dropDownMenu-${id}`);
                if (dropdown && !dropdown.contains(e.target)) {
                    menu.style.display = "none";
                }
            });
        },

        ReplyCommentToggle(e) {
            const id = e.target.dataset.id;
            const collapseElement = document.querySelector(`#replySendReply-${id}`);
            const txtInput = document.getElementById(`replyCommentInput-${id}`);
            if (collapseElement) {
                const collapseInstance = bootstrap.Collapse.getOrCreateInstance(collapseElement, { toggle: false });
                collapseInstance.toggle();
            }
            if (txtInput) {
                txtInput.hidden = false;
                txtInput.focus();
            }
        },

        ReplyOfReplyComment(e) {
            const id = e.target.dataset.id;
            const collapseElement = document.querySelector(`#replyOfReplyView-${id}`);
            const txtInput = document.getElementById(`replyOfCommentInput-${id}`);
            if (collapseElement) {
                const collapseInstance = bootstrap.Collapse.getOrCreateInstance(collapseElement, { toggle: false });
                collapseInstance.toggle();
            }
            if (txtInput) {
                txtInput.hidden = false;
                txtInput.focus();
            }
        },

        ViewRepliesToggle(e) {
            const id = e.target.dataset.id;
            const collapseElement = document.getElementById(`replyView-${id}`);
            if (collapseElement) {
                const collapseInstance = bootstrap.Collapse.getOrCreateInstance(collapseElement, {
                    toggle: false
                });
                collapseInstance.toggle();
            }

            let loadedCommentsReplies = 5;
            let triggerCommentsRepliesCounts = 2;
            let commentsRepliesLoading = false;
            let blockAutoLoad = false;
            const totalCommentsRepliesRecords = e.target.dataset.total;

            const repliesObserver = new IntersectionObserver(entries => {
                if (!entries[0].isIntersecting || commentsRepliesLoading) return;
                if (!blockAutoLoad) {
                    blockAutoLoad = true;
                    return;
                }
                commentsRepliesLoading = true;
                if (loadedCommentsReplies >= totalCommentsRepliesRecords) {
                    repliesObserver.disconnect();
                    commentsRepliesLoading = false;
                    return;
                }

                loadMoreReplies(id, triggerCommentsRepliesCounts);
                triggerCommentsRepliesCounts++;
                loadedCommentsReplies += 5;
                commentsRepliesLoading = false;
            });
            repliesObserver.observe(document.getElementById(`commentRepliesObserver-${id}`));
        },

        ViewReplyOfReplyToggle(e) {
            const id = e.target.dataset.id;
            const collapseElement = document.querySelector(`#replyOfView-${id}`);
            if (collapseElement) {
                const collapseInstance = bootstrap.Collapse.getOrCreateInstance(collapseElement, {
                    toggle: false
                });
                collapseInstance.toggle();
            }

            let loadedReplies = 5;
            let triggerRepliesCounts = 2;
            let repliesLoading = false;
            let blockAutoLoad = false;
            const totalRepliesRecords = e.target.dataset.total;

            const repliesObserver = new IntersectionObserver(entries => {
                if (!entries[0].isIntersecting || repliesLoading) return;
                if (!blockAutoLoad) {
                    blockAutoLoad = true;
                    return;
                }
                repliesLoading = true;
                if (loadedReplies >= totalRepliesRecords) {
                    repliesObserver.disconnect();
                    repliesLoading = false;
                    return;
                }

                loadMoreRepliesofReplies(id, triggerRepliesCounts);
                triggerRepliesCounts++;
                loadedReplies += 5;
                repliesLoading = false;
            });
            repliesObserver.observe(document.querySelector(`#repliesOfReplyObserver-${id}`));
        },

    };

    const eventListenerInputMethods =
    {
        CommentInput(event) {
            const id = event.target.dataset.id;
            const button = document.getElementById(`commentButton-${id}`);
            if (!button) return;
            button.classList.toggle("d-none", event.target.value.trim() === "");
            button.disabled = false;
        },

        ReplyCommentInput(event) {
            const commentId = event.target.dataset.id;
            const button = document.getElementById(`replyCommentButton-${commentId}`);
            if (!button) return;
            button.classList.toggle("d-none", event.target.value.trim() === "");
            button.disabled = false;
        },

        ReplyOfReplyInput(e) {
            const id = e.target.dataset.id;
            const button = document.getElementById(`replyOfCommentButton-${id}`);
            if (!button) return;
            button.classList.toggle("d-none", e.target.value.trim() === "");
            button.disabled = false;
        }
    };

    const eventListenerSubmitMethods =
    {
        async PostForm(e) {
            e.preventDefault();
            const form = e.target;
            const formData = new FormData(form);
            const txtContent = formData.get("Content");
            let imageContent = formData.get("postImage");
            const postBgColour = formData.get("PostBgColour");
            if (txtContent === "" && imageContent.size === 0) {
                e.preventDefault();
                toastr.error("Cannot create a empty post, please type something or add a picture!!!");
            } else {
                try {
                    const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
                    const res = await response.json();
                    if (res.success) {
                        document.getElementById("createPostOverlay").classList.toggle("d-none", true);
                        let image = "";
                        let bgColour = "";
                        let postMsg = "";
                        if (postBgColour) {
                            bgColour = `<div class="post-bgcard" style="background-color: ${postBgColour}">
                                                <div class="post-bgtext p-2">
                                                    ${txtContent}
                                                </div>  
                                </div>`;
                        }
                        if (txtContent && !postBgColour) {
                            postMsg = `<span class="p-2">${txtContent}</span>`;
                        }
                        if (imageContent.size != 0) {
                            const url = URL.createObjectURL(imageContent);
                            image = `<img src="${url}" class="post-image img-fluid rounded mb-0" style="width : 100%; max-height : 450px;  object-fit: cover;" alt="Post image">`
                        }
                        const container = document.getElementById("justPosted");
                        container.insertAdjacentHTML("afterbegin",
                            `<div class="card shadow-sm border-0 rounded-4 mb-4 gap-0">                             
                                        <div class="card-body p-0">
                                        <div class="d-flex align-items-center p-2">
                                            ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle" style="width:45px;height:45px;object-fit:cover;" />` :
                                `<div class="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center fw-bold" style="width:45px;height:45px;">
                                                    ${loggedInUserName.charAt(0).toUpperCase() ?? "?"}
                                                    </div>`}                                      
                                            <div class="col ms-1">
                                                <h6 class="mb-0 fw-bold">${loggedInUserName.charAt(0).toUpperCase() + loggedInUserName.slice(1) + " " + loggedInLastName.charAt(0).toUpperCase() + loggedInLastName.slice(1)}</h6>
                                                <small class="text-muted">
                                                    <i class="bi bi-clock me-1"></i>Just now
                                                </small>
                                            </div>
                                            <div class="dropdown ms-auto">
                                                <button class="btn fw-bolder" type="button">
                                                    &#8230;
                                                </button>
                                                <ul class="dropdown-menu custom-dropdown">
                                                    <li><a class="dropdown-item" href="#"><i class="bi bi-pencil me-2"></i>Edit Post</a></li>
                                                    <li><a class="dropdown-item" href="#"><i class="bi bi-share me-2"></i>Share</a></li>
                                                    <li><hr class="dropdown-divider"></li>
                                                    <li><a class="dropdown-item text-danger" href="#"><i class="bi bi-trash me-2"></i>Delete</a></li>
                                                </ul>
                                            </div>                                       
                                        </div>
                                        ${bgColour}
                                        ${postMsg}
                                        <div class="p-0">${image}<div>
                                        <div class="d-flex justify-content-between text-muted">  
                                        <div></div>
                                        <div>
                                            <span> <i class="bi bi-chat me-1"></i> </span>
                                            <span> <i class="fa-solid fa-share"></i> </span>
                                        </div>
                                    </div>
                                    <hr class="dropdown mt-2 mb-0">
                                    <div class="d-flex justify-content-around mb-1 p-2">
                                        <button class="btn btn-link w-100 me-2 text-decoration-none text-muted like-btn active" data-action="Like">
                                            <i class="bi bi-hand-thumbs-up"></i> Like</button>
                                        <button class="btn btn-link w-100 me-2 text-decoration-none text-muted" data-action="CommentsToggle">
                                            <i class="bi  bi-chat"></i> Comment</button>
                                        <button class="btn btn-link w-100 text-decoration-none text-muted" data-action="Share">
                                            <i class="bi  bi-share"></i> Share
                                        </button>
                                    </div>

                                    </div>
                            </div>`);
                        form.reset();
                        eventListenerClickMethods.CancelPostForm();
                        toastr.success("Succesfully created a Post.");
                    } else {
                        toastr.error(`Failed to create a post due to : ${res.message}`);
                    }
                } catch (err) {
                    toastr.error(`${err.message} or Network error. Try again.`);
                }
            }

        },

        async CommentForm(e) {
            const id = e.target.dataset.id;
            e.preventDefault();
            const form = e.target;
            const formData = new FormData(form);
            const message = formData.get("Message");
            try {
                const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
                const res = await response.json();
                if (res.success) {
                    let imageContent = '';
                    if (loggedInUserProfile && loggedInUserProfile.trim() !== "") {
                        imageContent = `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`;
                    } else {
                        imageContent = `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">
                                                ${loggedInUserName.charAt(0).toUpperCase()}
                                            </div>`;
                    }
                    const noCommentDefaultMessage = document.getElementById(`noComment-${id}`);
                    if (noCommentDefaultMessage) {
                        if (window.getComputedStyle(noCommentDefaultMessage).display != "none")
                            noCommentDefaultMessage.style.display = "none";
                    }
                    const container = document.querySelector(`#displayer-${id}`);
                    container.insertAdjacentHTML("afterbegin", `
                            <div class="d-flex mb-2">
                                ${imageContent}
                                <ul class="list-unstyled">
                                    <li>
                                        <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                            <small class="fw-bold">${loggedInUserName.charAt(0).toUpperCase() + loggedInUserName.slice(1) + ' ' + loggedInLastName.charAt(0).toUpperCase() + loggedInLastName.slice(1)}</small>
                                            <p class="mb-1 small">${message}</p>
                                        </div>
                                    </li>
                                    <li>
                                        <div class="d-flex justify-content-between align-items-center mb-1">
                                            <span class="text-muted small lh-sm flex-shrink-0 me-2">just now</span>
                                            <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                                <button class="btn btn-sm p-0 text-muted lh-sm">Reply</button>
                                            </div>
                                        </div>
                                    </li>
                                </ul>
                            </div>`);
                    form.reset();
                    const submitBtn = document.getElementById(`commentButton-${id}`);
                    submitBtn.disabled = true;
                    submitBtn.classList.toggle("d-none", true);
                    const currentTotalComments = document.getElementById(`totalComments-${id}`);
                    if (currentTotalComments) {
                        currentTotalComments.textContent++;
                    } else {
                        const firstCommentCounts = document.getElementById(`firstComment-${id}`);
                        firstCommentCounts.textContent ? firstCommentCounts.textContent++ : firstCommentCounts.innerHTML = 1;
                    }

                } else {
                    toastr.error("Failed to send a comment due to : ");
                }
            } catch (err) {
                toastr.error(`${err.message} or Network error. Try again.`);
            }
        },

        async ReplyCommentForm(e) {
            const id = e.target.dataset.id;
            e.preventDefault();
            const form = e.target;
            const formData = new FormData(form);
            const message = formData.get("Message");
            if (!message) return toastr.error("Cannot send an empty comment! please say or add something..");
            try {
                const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
                if (response.status === 429) {
                    const retryTime = parseInt(response.headers.get("Retry-After")) || 15;
                    return rateLimitingError(retryTime);
                }

                const res = await response.json();
                if (res.success) {
                    let imageContent = '';
                    if (loggedInUserProfile && loggedInUserProfile.trim() !== "") {
                        imageContent = `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`;
                    } else {
                        imageContent = `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">
                                                ${loggedInUserName.charAt(0).toUpperCase()}
                                            </div>`;
                    }
                    const visibilityCheck = document.getElementById(`replyBtn-${id}`);
                    const collapseElement = document.querySelector(`#replyView-${id}`);
                    if (!collapseElement.classList.contains("show")) {
                        bootstrap.Collapse.getOrCreateInstance(collapseElement, { toggle: false }).show();
                    }
                    const container = collapseElement;
                    container.insertAdjacentHTML("afterbegin", `
                            ${visibilityCheck ? "" : `<div class="view-data-btn" id="replyBtn-${id}"> <small>View 1 Replies</small> </div>`}
                            <div class="d-flex mb-2">
                                ${imageContent}
                                <ul class="list-unstyled">
                                    <li>
                                        <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                            <small class="fw-bold">${loggedInUserName.charAt(0).toUpperCase() + loggedInUserName.slice(1) + ' ' + loggedInLastName.charAt(0).toUpperCase() + loggedInLastName.slice(1)}</small>
                                            <p class="mb-1 small">${message}</p>
                                        </div>
                                    </li>
                                    <li>
                                    <div class="d-flex justify-content-between align-items-center mb-1">
                                        <span class="text-muted small lh-sm flex-shrink-0 me-2">just now</span>
                                        <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                            <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                            <button class="btn btn-sm p-0 text-muted lh-sm">Reply</button>
                                        </div>
                                    </div>
                                    </li>
                                </ul>
                            </div>`);
                    form.reset();
                    const submitBtn = document.getElementById(`replyCommentButton-${id}`);
                    submitBtn.disabled = true;
                    submitBtn.classList.toggle("d-none", true);
                } else {
                    toastr.error("Failed to send a reply due to : ");
                }
            } catch (err) {
                toastr.error(`${err.message} or Network error. Try again.`);
            }
        },

        async ReplyOfReplyForm(e) {
            const id = e.target.dataset.id;
            e.preventDefault();
            const form = e.target;
            const formData = new FormData(form);
            const message = formData.get("Message");
            try {
                const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
                const res = await response.json();
                if (res.success) {
                    let imageContent = '';
                    if (loggedInUserProfile && loggedInUserProfile.trim() !== "") {
                        imageContent = `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`;
                    } else {
                        imageContent = `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">
                                                ${loggedInUserName.charAt(0).toUpperCase()}
                                            </div>`;
                    }

                    const visibilityCheck = document.getElementById(`replyOfBtn-${id}`);
                    const collapseElement = document.querySelector(`#replyOfView-${id}`);
                    if (!collapseElement.classList.contains("show")) {
                        bootstrap.Collapse.getOrCreateInstance(collapseElement, { toggle: false }).show();
                    }

                    const container = collapseElement;
                    container.insertAdjacentHTML("afterbegin", `
                            ${visibilityCheck ? "" : `<div class="view-data-btn" id="replyOfBtn-${id}"> <small>View 1 Replies</small> </div>`}
                            <div class="d-flex mb-2">
                                ${imageContent}
                                <ul class="list-unstyled">
                                    <li>
                                        <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                            <small class="fw-bold">${loggedInUserName.charAt(0).toUpperCase() + loggedInUserName.slice(1) + ' ' + loggedInLastName.charAt(0).toUpperCase() + loggedInLastName.slice(1)}</small>
                                            <p class="mb-1 small">${message}</p>
                                        </div>
                                    </li>
                                    <li>
                                        <div class="d-flex justify-content-between align-items-center mb-1">
                                        <span class="text-muted small lh-sm flex-shrink-0 me-2">just now</span>
                                        <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                            <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                        </div>
                                        </div>
                                    </li>
                                </ul>
                            </div>`);
                    form.reset();
                    const submitBtn = document.getElementById(`replyOfCommentButton-${id}`);
                    submitBtn.disabled = true;
                    submitBtn.classList.toggle("d-none", true);
                } else {
                    toastr.error("Failed to send a reply");
                }
            } catch (err) {
                console.log(err);
                toastr.error("Failed to send a reply. Try again later.");
            }

        }

    };


    document.addEventListener("click", function (event) {
        const click = event.target.dataset.action;
        if (!click) return;
        const handler = eventListenerClickMethods[click];
        if (handler) handler(event);
    });

    document.addEventListener("input", function (event) {
        const action = event.target.dataset.action;
        if (!action) return;
        const handler = eventListenerInputMethods[action];
        if (handler) handler(event);
    });

    document.addEventListener("submit", function (event) {
        const submission = event.target.dataset.action;
        if (!submission) return;
        const handler = eventListenerSubmitMethods[submission];
        if (handler) handler(event);
    });








});

async function loadPosts(pageNumber) {
    try {
        const result = await PostsApiRequest.getPosts(pageSize, pageNumber);
        const data = result.data;
        const posts = data.map(res => {
            let contentNoBgColour = "";
            let likesIcon = "";
            let liked = "";
            const createdOn = new Date(res.createdOn);
            const date = createdOn.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
            const time = createdOn.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
            const timeFormat = `${date} • ${time}`;
            if (res.content && !res.postBgColour) contentNoBgColour = `<span class="p-2">${res.content}</span>`;
            const totalLikes = res.postLikes.length;
            if (totalLikes > 0) {
                likesIcon = `<span id="totalLikes-${res.id}">${totalLikes}</span>  
                                <i class="bi bi-heart-fill text-danger me-1"></i>`;
            }
            const likedByMe = res.postLikes.some(x => x.username === loggedInUserName);
            const isMobile = window.matchMedia("(max-width: 768px)").matches;
            return `<div class="card shadow-sm border-0 rounded-4 mb-4 gap-0">                             
                        <div class="card-body p-0">
                            <div class="d-flex align-items-center p-2">
                                ${res.userImageUrl ? `<img src="${res.userImageUrl}" id="viewProfile" data-id="${res.userId}" class="rounded-circle clickable" style="width:45px;height:45px;object-fit:cover;" />`
                                                   : `<div id="viewProfile" data-id="${res.userId}" class="rounded-circle bg-secondary text-white d-flex clickable align-items-center justify-content-center fw-bold" style="width:45px;height:45px;">
                                                         ${res.userName.charAt(0).toUpperCase() ?? "?"}
                                                      </div>`
                                 }                                      
                                <div class="col ms-1">
                                    <h6 class="mb-0 fw-bold clickable" id="viewProfile" data-id="${res.userId}">${res.userName.charAt(0).toUpperCase() + res.userName.slice(1) + " " + res.lastName.charAt(0).toUpperCase() + res.lastName.slice(1)}</h6>
                                    <small class="text-muted">
                                        <i class="bi bi-clock me-1"></i>${timeFormat}
                                    </small>
                                </div>
                                <div class="dropdown ms-auto" id="dropdown-${res.id}">
                                    <button class="btn fw-bolder" type="button" data-action="ToggleDropDownMenu" data-id="${res.id}">
                                        &#8230;
                                    </button>
                                    <ul class="dropdown-menu custom-dropdown" id="dropDownMenu-${res.id}">
                                        <li><a class="dropdown-item" href="#"><i class="bi bi-pencil me-2"></i>Edit Post</a></li>
                                        <li><a class="dropdown-item" href="#"><i class="bi bi-share me-2"></i>Share</a></li>
                                        <li><hr class="dropdown-divider"></li>
                                        <li><a class="dropdown-item text-danger" href="#"><i class="bi bi-trash me-2"></i>Delete</a></li>
                                    </ul>
                                </div>                                       
                            </div>
                            ${res.postBgColour ? ` <div class="post-bgcard" style="background-color: ${res.postBgColour}">
                                        <div class="post-bgtext p-2">${res.content}</div>
                                        </div>` : ``}
                            ${contentNoBgColour}
                            ${res.imageContentUrl ? `<img src="${res.imageContentUrl}" class="post-image img-fluid rounded mb-0" 
                                                            style="width: 100%; max-height: 450px; object-fit: cover;" alt="Post image">` : ``}
                            <div class="d-flex justify-content-between text-muted">  
                            <div>
                                <div>
                                    <span class="me-3" id="LikesContainer-${res.id}"> 
                                        ${likesIcon}                                   
                                    </span>
                                </div>
                            </div>
                            <div>
                                <span>
                                    ${res.totalComments > 0 ? res.totalComments : ""}
                                    <i class="bi bi-chat me-1"></i>
                                </span>
                                <span>
                                    ${res.shares.length > 0 ? res.shares.length : ""}
                                    <i class="fa-solid fa-share"></i>
                                </span>
                            </div>
                            </div>
                            <hr class="dropdown mt-2 mb-0">
                            <div class="d-flex justify-content-around mb-1 p-2">
                                ${likedByMe ? `<button class="btn btn-link w-100 me-2 text-decoration-none text-muted like-btn" data-action="Like" data-id="${res.id}">
                                                <i class="bi-hand-thumbs-up-fill" data-action="Like" data-id="${res.id}" style="color: #0d6efd"></i> like
                                        </button>` : ` <button class="btn btn-link w-100 me-2 text-decoration-none text-muted like-btn" data-action="Like" data-id="${res.id}">
                                                            <i class="bi-hand-thumbs-up" data-action="Like" data-id="${res.id}"></i> like
                                                        </button>`}
                                <button class="btn btn-link w-100 me-2 text-decoration-none text-muted" data-action="CommentsToggle" data-id="${res.id}">
                                    <i class="bi bi-chat" data-action="CommentsToggle" data-id="${res.id}"></i> Comment
                                </button>
                                <button class="btn btn-link w-100 text-decoration-none text-muted" data-action="Share" data-id="${res.id}">
                                    <i class="bi  bi-share"></i> Share
                                </button>
                            </div>
                            ${isMobile ? `<div class="overlay" id="overlay-${res.id}"></div>
                                            <div class="comment-pop-up" id="commentsPopUp-${res.id}">
                                                <div class="dragHandle" id="dragHandle-${res.id}"></div>
                                                    <div class="overflow-auto mt-4 w-100 " style="max-height: 340px;">
                                                        <div id="displayMobileComments-${res.id}"></div>
                                                            <div id="sendCommentBtn-${res.id}"></div>
                                                    </div>
                                                </div>`
                    : `<div class="reply-group-${res.id} collapse mt-3 mb-2" id="commentsContents-${res.id}">
                                        <div class="overflow-auto mb-2 p-2" id="displayer-${res.id}" style="max-height: 350px"></div>
                                            <div id="sendCommentBtn-${res.id}"></div>
                                        </div>`}
                        </div>
                    </div> `;
        }).join("");
        document.querySelector("#morePostContent").insertAdjacentHTML("beforeend", posts);

        const profile = document.querySelectorAll('#viewProfile');
        profile.forEach(element => {
            element.addEventListener("click", (e) => {
                const userId = e.target.dataset.id;
                window.location.href = `Home/ExternalUserProfile?userId=${userId}`;
            });
        });

    } catch (error) {
        if (error.code === "ECONNABORTED") {
            return document.querySelector("#morePostContent").insertAdjacentHTML("beforeend", ` 
                            <div class="text-center">
                                <p class="text-muted mb-2">Please refresh or try again later. </p>
                                <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                                    <i class="bi bi-plus-circle me-2"></i>Refresh
                                </button>
                            </div>`);
        }

        document.querySelector("#morePostContent").insertAdjacentHTML("beforeend", ` 
                    <div class="text-center">
                        <i class="bi bi-exclamation-triangle fs-1 text-danger"></i>
                        <h5>Failed to load more feeds.</h5>
                        <h6>Technical Issue!<br />We currently attending to the issue.</h6>
                        <p class="text-muted mb-2">Please refresh or try again later. </p>
                        <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                            <i class="bi bi-plus-circle me-2"></i>Refresh
                        </button>
            </div>`);
    }
}

async function displayMobileComments(postId) {
    const result = await PostsApiRequest.getComments(postId, pageSize, currentPage);
    const res = result.data;
    const data = document.getElementById(`displayMobileComments-${postId}`);
    if (!res || res.length !== 0) {
        const html = res.map(comment => {
            let repliesDisplayer = "";
            let viewRepliesBtn = "";
            const commentsCount = comment.reply.length;
            if (commentsCount > 0) {
                viewRepliesBtn = `<div class="view-data-btn small" data-action="ViewRepliesToggle" data-id="${comment.id}"  id="replyBtn-${comment.id}">View ${commentsCount} Replies</div>`;
                comment.reply.forEach(res => {
                    const repliesTime = dateProcessing(res.sentOn);
                    let viewRepliesOfBtn = "";
                    let displayReplyOfReply = "";
                    const replyOfReplyCount = res.replies.length;
                    if (replyOfReplyCount > 0) {
                        res.replies.forEach(replyOf => {
                            const replyOfReplyTime = dateProcessing(replyOf.sentOn);
                            viewRepliesOfBtn = `<div class="view-data-btn small" data-action="ViewReplyOfReplyToggle" data-id="${res.id}" id="replyOfBtn-${res.id}">View ${replyOfReplyCount} Replies</div>`;
                            displayReplyOfReply += `<div class="d-flex mb-2">
                                                        ${replyOf.userImageUrl ? `<img src="${replyOf.userImageUrl}" data-action="ViewExternalUser" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                                                                               : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${replyOf.userName.charAt(0).toUpperCase() ?? "?"}</div>`
                                                        }
                                                        <ul class="list-unstyled overflow-hidden px-1">
                                                            <li>
                                                                <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                                                <small class="fw-bold">${replyOf.userName.charAt(0).toUpperCase() + replyOf.userName.slice(1) + ' ' + replyOf.lastName.charAt(0).toUpperCase() + replyOf.lastName.slice(1)}</small>
                                                                <p class="mb-1 small">${replyOf.message}</p>
                                                                </div>
                                                                    <div class="d-flex justify-content-between align-items-center mb-1">
                                                                    <span class="text-muted small lh-sm flex-shrink-0 me-2">${replyOfReplyTime}</span>
                                                                    <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                                        <button class="btn btn-sm p-0 text-muted lh-sm">Like</button>
                                                                    </div>
                                                                </div>
                                                            </li>
                                                        </ul>
                                                    </div>`;

                        });
                    }

                    repliesDisplayer += `<div class="d-flex mb-2">
                                            ${res.userImageUrl ? `<img src="${res.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                            : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                            <ul class="list-unstyled overflow-hidden px-1">
                                                <li>
                                                    <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                                    <small class="fw-bold">${res.userName.charAt(0).toUpperCase() + res.userName.slice(1) + ' ' + res.lastName.charAt(0).toUpperCase() + res.lastName.slice(1)}</small>
                                                    <p class="mb-1 small">${res.message}</p>
                                                    </div>
                                                    <div class="d-flex justify-content-between align-items-center mb-1">
                                                        <span class="text-muted small lh-sm flex-shrink-0 me-2">${repliesTime}</span>
                                                        <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                            <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                                            <button class="btn btn-sm p-0 text-muted lh-sm" data-action="ReplyOfReplyComment" data-id="${res.id}" id="replyOfReplyBtn-${res.id}">Reply</button>
                                                        </div>
                                                        </div>
                                                </li>
                                                <li>
                                                    <div class="collapse mt-3 mb-4" id="replyOfReplyView-${res.id}">
                                                        <form id="replyOfReplyForm-${res.id}" action="Home/SendReplyOfReply" method="post" enctype="multipart/form-data">
                                                            <div class="d-flex" style="height: 15px;">
                                                                <input type="hidden" name="ReplyId" value="${res.id}" />
                                                                <input type="hidden" name="UserName" value="${loggedInUserName}" />
                                                                <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                                                <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                                                ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                            : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                                                <div class="input-group" data-post-id="${res.id}">
                                                                    <textarea name="Message" data-action="ReplyOfReplyInput" data-id="${res.id}" id="replyOfCommentInput-${res.id}" class="form-control form-control-sm rounded-pill"
                                                                            placeholder="Write a reply..." autocomplete="off" style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                                                    <button type="submit" id="replyOfCommentButton-${res.id}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                                        <i class="bi bi-send"></i>
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </form>
                                                    </div>
                                                </li>
                                                <li>
                                                    ${viewRepliesOfBtn}
                                                    <div class="collapse mt-1" id="replyOfView-${res.id}">
                                                        ${displayReplyOfReply}
                                                    </div>
                                                </li>
                                            </ul>
                    </div>`;


                });
            }

            const commentTime = dateProcessing(comment.sentOn);
            return `<div class="d-flex">
                            ${comment.userImageUrl ? `<img src="${comment.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                    : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${comment.userName.charAt(0).toUpperCase()}</div>`}
                            <ul class="list-unstyled overflow-hidden">
                                <li>
                                    <div class="bg-light rounded p-2 flex-grow-1 text-break">
                                    <small class="fw-bold">${comment.userName.charAt(0).toUpperCase() + comment.userName.slice(1) + " " + comment.lastName.charAt(0).toUpperCase() + comment.lastName.slice(1)}</small>
                                    <p class="mb-1 small">${comment.message}</p>
                                    </div>
                                        <div class="d-flex justify-content-between align-items-center mb-1">
                                        <span class="text-muted small lh-sm flex-shrink-0 me-2">${commentTime}</span>
                                        <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                            <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                            <button class="btn btn-sm p-0 text-muted lh-sm" data-action="ReplyCommentToggle" data-id="${comment.id}" id="replyCommentsBtn-${comment.id}">
                                                Reply
                                            </button>
                                        </div>
                                    </div>
                                </li>
                                <li>
                                    <div class="collapse mt-3 mb-4" id="replySendReply-${comment.id}">
                                        <form id="replyCommentForm-${comment.id}" action="Home/SendReplyComment" method="post" enctype="multipart/form-data">
                                            <div class="d-flex" style="height: 13px;">
                                                <input type="hidden" name="CommentId" value="${comment.id}" />
                                                <input type="hidden" name="UserName" value="${loggedInUserName}" />
                                                    <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                                <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                                ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                    : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                                <div class="input-group me-2" data-post-id="${comment.id}">
                                                    <textarea data-action="ReplyCommentInput" data-id="${comment.id}" id="replyCommentInput-${comment.id}" 
                                                            class="form-control form-control-sm rounded-pill" placeholder="Write a reply..." autocomplete="off" style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                                    <button type="submit" id="replyCommentButton-${comment.id}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                        <i class="bi bi-send"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        </form>
                                    </div>
                                </li>
                                <li>
                                    ${viewRepliesBtn}
                                    <div class="collapse mt-1" id="replyView-${comment.id}"> ${repliesDisplayer} </div>
                                </li>
                            </ul>
                        </div>`
        }).join("");
        data.innerHTML = html;
    } else {
        data.innerHTML = `<div class="text-center py-2 mb-4 mt-4">
                    <div class="display-1 text-muted mb-2">
                        <i class="bi bi-chat-square-text"></i>
                    </div>
                    <h3 class="mb-2">No comments yet</h3>
                    <p class="text-muted mb-2">Be the first to share your thoughts on this post!</p>
            </div>`;
    }

    const sendCommentBtn = document.getElementById(`sendCommentBtn-${postId}`);
    sendCommentBtn.innerHTML = `<form  id="commentForm-${postId}" action="Home/SendComment" method="post" data-action="CommentForm" data-id="${postId}" enctype="multipart/form-data">
                                        <div class="d-flex px-1 mb-1 fixed-btn" style="width: 95%; height: 35px;">
                                            <input type="hidden" name="PostId" value="${postId}" />
                                            <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                            <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                            ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
            : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                            <div class="input-group" data-post-id="${postId}">
                                                <textarea name="Message" id="commentInput-${postId}" data-action="CommentInput" data-id="${postId}" class="form-control form-control-sm rounded-pill flex-grow-1"
                                                        placeholder="Write a comment..." autocomplete="off" style="height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                                <button type="submit" id="commentButton-${postId}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                    <i class="bi bi-send"></i>
                                                </button>
                                            </div>
                                        </div>
        </form>`;
}

function handleCommentsDrag(postId) {
    const commentPopUp = document.getElementById(`commentsPopUp-${postId}`);
    const hideBgContent = document.getElementById(`overlay-${postId}`);
    let startY = 0;
    let currentY = 0;
    let dragging = false;
    commentPopUp.addEventListener("touchstart", startDrag);
    commentPopUp.addEventListener("mousedown", startDrag);

    function startDrag(e) {
        dragging = true;
        startY = e.touches ? e.touches[0].clientY : e.clientY;
        commentPopUp.style.transition = "none";

        document.addEventListener("touchmove", drag);
        document.addEventListener("mousemove", drag);
        document.addEventListener("touchend", endDrag);
        document.addEventListener("mouseup", endDrag);
    }

    function drag(e) {
        if (!dragging) return;
        currentY = e.touches?.[0]?.clientY ?? e.clientY;
        const diff = currentY - startY;
        if (diff > 0) commentPopUp.style.transform = `translateY(${diff}px)`;
    }

    function endDrag() {
        dragging = false;
        commentPopUp.style.transform = 'translateY(0)';
        if (currentY - startY > 100) {
            commentPopUp.classList.remove("show");
            hideBgContent.style.opacity = "0";
            hideBgContent.style.pointerEvents = "none";
            document.body.style.overflow = "";
        } else {
            commentPopUp.classList.add("show");
            hideBgContent.style.opacity = "1";
            hideBgContent.style.pointerEvents = "auto";
            document.body.style.overflow = "hidden";
        }

        document.removeEventListener("touchmove", drag);
        document.removeEventListener("mousemove", drag);
        document.removeEventListener("touchend", endDrag);
        document.removeEventListener("mouseup", endDrag);
    }

    document.getElementById(`dragHandle-${postId}`).addEventListener('click', async function () {
        commentPopUp.classList.remove("show");
        hideBgContent.style.opacity = "0";
        hideBgContent.style.pointerEvents = "none";
        document.body.style.overflow = "";
    });
}

function displayComments(postId, data) {
    const res = data;
    const display = document.getElementById(`displayer-${postId}`);
    display.classList.add("show");
    if (!res || res.length !== 0) {
        const html = res.map(comment => {
            if (comment.error != null) {
                return `<div class="text-center" id='errComment-${postId}'>
                                <div class="display-1 text-muted">
                                    <i class="bi bi-exclamation-triangle text-danger"></i>
                                </div>
                                <h5>Technical Issue!<br />We currently attending to the issue.</h5>
                                <p class="text-muted">Please refresh or try again later. </p>
                                <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                                    <i class="bi bi-plus-circle me-2"></i>Refresh
                                </button>
                            </div>`;
            }
            const commentTime = dateProcessing(comment.sentOn);
            let repliesDisplayer = "";
            let viewRepliesBtn = "";
            const commentsCount = comment.totalCommentReplies;
            if (commentsCount > 0) {
                viewRepliesBtn = `<div class="view-data-btn small" data-action="ViewRepliesToggle" data-id="${comment.id}"
                                        id="replyBtn-${comment.id}" data-total="${commentsCount}">
                                           View ${commentsCount} Replies
                                      </div>`;
                comment.reply.forEach(res => {
                    const repliesTime = dateProcessing(res.sentOn);
                    let viewRepliesOfBtn = "";
                    let displayReplyOfReply = "";
                    const replyOfReplyCount = res.totalReplies;
                    if (replyOfReplyCount > 0) {
                        res.replies.forEach(replyOf => {
                            const replyOfReplyTime = dateProcessing(replyOf.sentOn);
                            viewRepliesOfBtn = `<div class="view-data-btn small" data-action="ViewReplyOfReplyToggle" data-id="${res.id}" 
                                                    id="replyOfBtn-${res.id}" data-total="${replyOfReplyCount}">View ${replyOfReplyCount} Replies
                                                </div>`;
                            displayReplyOfReply += `<div class="d-flex mb-2">
                                                        ${replyOf.userImageUrl ? `<img src="${replyOf.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                                                                               : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${replyOf.userName.charAt(0).toUpperCase() ?? "?"}</div>`
                                                        }
                                                        <ul class="list-unstyled overflow-hidden px-1">
                                                            <li>
                                                                <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                                                    <small class="fw-bold">${replyOf.userName.charAt(0).toUpperCase() + replyOf.userName.slice(1) + ' ' + replyOf.lastName.charAt(0).toUpperCase() + replyOf.lastName.slice(1)}</small>
                                                                    <p class="mb-1 small">${replyOf.message}</p>
                                                                </div>
                                                                <div class="d-flex justify-content-between align-items-center mb-1">
                                                                    <span class="text-muted small lh-sm flex-shrink-0 me-2">${replyOfReplyTime}</span>
                                                                    <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                                        <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                                                    </div>
                                                                    </div>
                                                            </li>
                                                        </ul>
                                                    </div>`;
                        });
                    }
                    repliesDisplayer += `<div class="d-flex mb-2">
                                        ${res.userImageUrl ? `<img src="${res.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                            : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                        <ul class="list-unstyled overflow-hidden">
                                            <li>
                                                <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                                <small class="fw-bold">${res.userName.charAt(0).toUpperCase() + res.userName.slice(1) + ' ' + res.lastName.charAt(0).toUpperCase() + res.lastName.slice(1)}</small>
                                                <p class="mb-1 small">${res.message}</p>
                                                </div>
                                                <div class="d-flex justify-content-between align-items-center mb-1">
                                                    <span class="text-muted small lh-sm flex-shrink-0 me-2">${repliesTime}</span>
                                                    <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                        <button class="btn btn-sm p-0 text-muted lh-sm">Like</button>
                                                        <button class="btn btn-sm p-0 text-muted lh-sm" data-action="ReplyOfReplyComment" data-id="${res.id}" id="replyOfReplyBtn-${res.id}">Reply</button>
                                                    </div>
                                                </div>
                                            </li>
                                            <li>
                                                <div class="collapse mt-3 mb-4" id="replyOfReplyView-${res.id}">
                                                    <form id="replyOfReplyForm-${res.id}" action="Home/SendReplyOfReply" data-action="ReplyOfReplyForm" data-id="${res.id}" method="post" enctype="multipart/form-data">
                                                        <div class="d-flex" style="height: 12px;">
                                                            <input type="hidden" name="ReplyId" value="${res.id}" />
                                                            <input type="hidden" name="UserName" value="${loggedInUserName}" />
                                                            <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                                            <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                                            ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                            : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                                                <div class="input-group me-2" data-post-id="${res.id}">
                                                                    <textarea name="Message" data-action="ReplyOfReplyInput" data-id="${res.id}" id="replyOfCommentInput-${res.id}" class="form-control form-control-sm rounded-pill flex-grow-1"
                                                                            placeholder="Write a reply..." autocomplete="off" style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                                                    <button type="submit" id="replyOfCommentButton-${res.id}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                                        <i class="bi bi-send"></i>
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </form>
                                                    </div>
                                            </li>
                                            <li>
                                                ${viewRepliesOfBtn}
                                                <div class="collapse mt-1" id="replyOfView-${res.id}">
                                                    ${displayReplyOfReply}                                                    
                                                </div>
                                                <div id="repliesOfReplyObserver-${res.id}"></div>
                                            </li>
                                        </ul>
                                    </div>`;
                });
            }
            return `<div class="d-flex">
                        ${comment.userImageUrl ? `<img src="${comment.userImageUrl}" data-action="ViewExternalUser" data-userid="${comment.userId}"  class="rounded-circle me-2 clickable" style="width: 32px; height: 32px;">`
                                               : `<div data-action="ViewExternalUser" data-userid="${comment.userId}" class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">
                                                     ${comment.userName.charAt(0).toUpperCase()}
                                                  </div>`
                        }
                        <ul class="list-unstyled overflow-hidden">
                            <li>
                                <div class="bg-light rounded p-2 flex-grow-1 text-break">
                                <small class="fw-bold clickable" data-action="ViewExternalUser" data-userid="${comment.userId}">${comment.userName.charAt(0).toUpperCase() + comment.userName.slice(1) + " " + comment.lastName.charAt(0).toUpperCase() + comment.lastName.slice(1)}</small>
                                <p class="mb-1 small">${comment.message}</p>
                                </div>
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <span class="text-muted small lh-sm flex-shrink-0 me-2">${commentTime}</span>
                                    <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                        <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                        <button class="btn btn-sm p-0 text-muted lh-sm" data-action="ReplyCommentToggle" data-id="${comment.id}" id="replyCommentsBtn-${comment.id}">Reply</button>
                                    </div>
                                </div>
                            </li>
                            <li>
                                <div class="collapse mt-3 mb-4 flex-grow-1" id="replySendReply-${comment.id}">
                                    <form id="replyCommentForm-${comment.id}" action="Home/SendReplyComment" data-action="ReplyCommentForm" data-id="${comment.id}" method="post" enctype="multipart/form-data">
                                        <div class="d-flex" style="height: 12px;">
                                            <input type="hidden" name="CommentId" value="${comment.id}" />
                                            <input type="hidden" name="UserName" value="${loggedInUserName}" />
                                                <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                            <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                            ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                    : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                            <div class="input-group me-2" data-post-id="${comment.id}">
                                                <textarea type="text" name="Message" data-action="ReplyCommentInput" data-id="${comment.id}" id="replyCommentInput-${comment.id}" class="form-control form-control-sm rounded-pill"
                                                        placeholder="Write a reply..." autocomplete="off" style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                                <button type="submit" id="replyCommentButton-${comment.id}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                    <i class="bi bi-send"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                </div>
                            </li>
                            <li>
                                ${viewRepliesBtn}
                                <div class="collapse mt-1" id="replyView-${comment.id}"> ${repliesDisplayer} </div>
                                <div id="commentRepliesObserver-${comment.id}"></div>
                            </li>
                        </ul>
                    </div>`
        }).join("");
        display.innerHTML = html;
    }
    else {
        display.innerHTML = `<div class="text-center py-2" id='noComment-${postId}'>
                                <div class="display-1 text-muted mb-2">
                                    <i class="bi bi-chat-square-text"></i>
                                </div>
                                <h3 class="mb-2">No comments yet</h3>
                                <p class="text-muted mb-2">Be the first to share your thoughts on this post!</p>
        </div>`;
    }
    const sendCommentBtn = document.getElementById(`sendCommentBtn-${postId}`);
    sendCommentBtn.innerHTML = `<form  id="commentForm-${postId}" action="Home/SendComment" data-action="CommentForm" data-id="${postId}" method="post" enctype="multipart/form-data">
                                    <div class="d-flex px-1" style="width : 95%; height : 35px;">
                                        <input type="hidden" name="PostId" value="${postId}" />
                                        <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                        <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                        ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
            : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                        <div class="d-flex col" data-post-id="${postId}">
                                            <textarea name="Message" id="commentInput-${postId}" data-action="CommentInput" data-id="${postId}" class="form-control form-control-sm rounded-pill flex-grow-1"
                                                    placeholder="Write a comment..." autocomplete="off" style="height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                            <button type="submit" id="commentButton-${postId}" class="btn d-none btn-primary rounded-pill ms-2 px-3">
                                                <i class="bi bi-send"></i>
                                            </button>
                                        </div>
                                    </div>
        </form>`;
}

async function loadMoreComments(postId, pageNumber) {
    var result = await PostsApiRequest.getComments(postId, pageSize, pageNumber);
    const res = result.data;
    const html = res.map(comment => {
        if (comment.error != null) {
            return `<div class="text-center" id='errComment-${postId}'>
                            <div class="display-1 text-muted">
                                <i class="bi bi-exclamation-triangle text-danger"></i>
                            </div>
                            <h5>Technical Issue!<br />We currently attending to the issue.</h5>
                            <p class="text-muted">Please refresh or try again later. </p>
                            <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                                <i class="bi bi-plus-circle me-2"></i>Refresh
                            </button>
                        </div>`;
        }
        const commentTime = dateProcessing(comment.sentOn);
        let repliesDisplayer = "";
        let viewRepliesBtn = "";
        const commentsCount = comment.totalCommentReplies;
        if (commentsCount > 0) {
            viewRepliesBtn = `<div class="view-data-btn small" data-action="ViewRepliesToggle" data-id="${comment.id}" id="replyBtn-${comment.id}">View ${commentsCount} Replies</div>`;
            comment.reply.forEach(res => {
                const repliesTime = dateProcessing(res.sentOn);
                let viewRepliesOfBtn = "";
                let displayReplyOfReply = "";
                const replyOfReplyCount = res.totalReplies;
                if (replyOfReplyCount > 0) {
                    res.replies.forEach(replyOf => {
                        const replyOfReplyTime = dateProcessing(replyOf.sentOn);
                        viewRepliesOfBtn = `<div class="view-data-btn small" data-action="ViewReplyOfReplyToggle" data-id="${res.id}" 
                                               id="replyOfBtn-${res.id}" data-total="${replyOfReplyCount}"> View ${replyOfReplyCount} Replies
                                            </div>`;
                        displayReplyOfReply += `<div class="d-flex mb-2">
                                                    ${replyOf.userImageUrl ? `<img src="${replyOf.userImageUrl}" class="rounded-circle me-2 clickable" style="width: 32px; height: 32px;">`
                                                                           : `<div  class="avatar rounded-circle me-2 bg-primary text-white clickable" style="width: 32px; height: 32px;">
                                                                                 ${replyOf.userName.charAt(0).toUpperCase() ?? "?"}
                                                                              </div>`
                                                     }
                                                    <ul class="list-unstyled overflow-hidden px-1">
                                                        <li>
                                                            <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                                                <small class="fw-bold">${replyOf.userName.charAt(0).toUpperCase() + replyOf.userName.slice(1) + ' ' + replyOf.lastName.charAt(0).toUpperCase() + replyOf.lastName.slice(1)}</small>
                                                                <p class="mb-1 small">${replyOf.message}</p>
                                                            </div>
                                                            <div class="d-flex justify-content-between align-items-center mb-1">
                                                                <span class="text-muted small lh-sm flex-shrink-0 me-2">${replyOfReplyTime}</span>
                                                                <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                                    <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                                                </div>
                                                                </div>
                                                        </li>
                                                    </ul>
                                                </div>`;
                    });
                }
                repliesDisplayer += `<div class="d-flex mb-2">
                                    ${res.userImageUrl ? `<img src="${res.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                        : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                    <ul class="list-unstyled overflow-hidden">
                                        <li>
                                            <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                            <small class="fw-bold">${res.userName.charAt(0).toUpperCase() + res.userName.slice(1) + ' ' + res.lastName.charAt(0).toUpperCase() + res.lastName.slice(1)}</small>
                                            <p class="mb-1 small">${res.message}</p>
                                            </div>
                                            <div class="d-flex justify-content-between align-items-center mb-1">
                                                <span class="text-muted small lh-sm flex-shrink-0 me-2">${repliesTime}</span>
                                                <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                    <button class="btn btn-sm p-0 text-muted lh-sm">Like</button>
                                                    <button class="btn btn-sm p-0 text-muted lh-sm" data-action="ReplyOfReplyComment" data-id="${res.id}" id="replyOfReplyBtn-${res.id}">Reply</button>
                                                </div>
                                            </div>
                                        </li>
                                        <li>
                                            <div class="collapse mt-3 mb-4" id="replyOfReplyView-${res.id}">
                                                <form id="replyOfReplyForm-${res.id}" action="Home/SendReplyOfReply" data-action="ReplyOfReplyForm" data-id="${res.id}" method="post" enctype="multipart/form-data">
                                                    <div class="d-flex" style="height: 12px;">
                                                        <input type="hidden" name="ReplyId" value="${res.id}" />
                                                        <input type="hidden" name="UserName" value="${loggedInUserName}" />
                                                        <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                                        <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                                        ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                        : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                                            <div class="input-group me-2" data-post-id="${res.id}">
                                                                <textarea name="Message" data-action="ReplyOfReplyInput" data-id="${res.id}" id="replyOfCommentInput-${res.id}" class="form-control form-control-sm rounded-pill flex-grow-1"
                                                                        placeholder="Write a reply..." autocomplete="off" style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                                                <button type="submit" id="replyOfCommentButton-${res.id}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                                    <i class="bi bi-send"></i>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </form>
                                                </div>
                                        </li>
                                        <li>
                                            ${viewRepliesOfBtn}
                                            <div class="collapse mt-1" id="replyOfView-${res.id}">
                                                ${displayReplyOfReply}
                                            </div>
                                            <div id="repliesOfReplyObserver-${res.id}"></div>
                                        </li>
                                    </ul>
                                </div>`;
            });
        }

        return `<div class="d-flex">
                    ${comment.userImageUrl ? `<img src="${comment.userImageUrl}" data-action="ViewExternalUser" data-userid="${comment.userId}" class="rounded-circle me-2 clickable" style="width: 32px; height: 32px;">`
                                           : `<div data-action="ViewExternalUser" data-userid="${comment.userId}" class="avatar rounded-circle me-2 bg-primary text-white clickable" style="width: 32px; height: 32px;">
                                                 ${comment.userName.charAt(0).toUpperCase()}
                                              </div>`
                    }
                    <ul class="list-unstyled overflow-hidden">
                        <li>
                            <div class="bg-light rounded p-2 flex-grow-1 text-break">
                            <small class="fw-bold clickable" data-action="ViewExternalUser" data-userid="${comment.userId}">${comment.userName.charAt(0).toUpperCase() + comment.userName.slice(1) + " " + comment.lastName.charAt(0).toUpperCase() + comment.lastName.slice(1)}</small>
                            <p class="mb-1 small">${comment.message}</p>
                            </div>
                            <div class="d-flex justify-content-between align-items-center mb-1">
                                <span class="text-muted small lh-sm flex-shrink-0 me-2">${commentTime}</span>
                                <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                    <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                    <button class="btn btn-sm p-0 text-muted lh-sm" data-action="ReplyCommentToggle" data-id="${comment.id}" id="replyCommentsBtn-${comment.id}">Reply</button>
                                </div>
                            </div>
                        </li>
                        <li>
                            <div class="collapse mt-3 mb-4 flex-grow-1" id="replySendReply-${comment.id}">
                                <form id="replyCommentForm-${comment.id}" action="Home/SendReplyComment" data-action="ReplyCommentForm" data-id="${comment.id}" method="post" enctype="multipart/form-data">
                                    <div class="d-flex" style="height: 12px;">
                                        <input type="hidden" name="CommentId" value="${comment.id}" />
                                        <input type="hidden" name="UserName" value="${loggedInUserName}" />
                                            <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                        <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                        ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                        <div class="input-group me-2" data-post-id="${comment.id}">
                                            <textarea name="Message" data-action="ReplyCommentInput" data-id="${comment.id}" id="replyCommentInput-${comment.id}" class="form-control form-control-sm rounded-pill"
                                                    placeholder="Write a reply..." autocomplete="off" style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                            <button type="submit" id="replyCommentButton-${comment.id}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                <i class="bi bi-send"></i>
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </div>
                        </li>
                        <li>
                            ${viewRepliesBtn}
                            <div class="collapse mt-1" id="replyView-${comment.id}"> ${repliesDisplayer} </div>
                        </li>
                    </ul>
                </div>`
    }).join("");
    document.getElementById(`displayer-${postId}`).insertAdjacentHTML("beforeend", html);
}

async function loadMoreReplies(commentId, repliesPageNumber) {
    try {
        const results = await PostsApiRequest.getCommentReplies(commentId, pageSize, repliesPageNumber);
        const res = results.data;
        let repliesDisplayer = "";
        repliesDisplayer = res.map(data => {
            let displayReplyOfReply = "";
            let viewRepliesOfBtn = "";
            const replyOfReplyCount = data.totalReplies;
            if (replyOfReplyCount > 0) {
                data.replies.forEach(replyOf => {
                    const replyOfReplyTime = dateProcessing(replyOf.sentOn);
                    viewRepliesOfBtn = `<div class="view-data-btn small" data-action="ViewReplyOfReplyToggle" data-id="${data.id}" 
                                              data-total="${replyOfReplyCount}" id="replyOfBtn-${data.id}">View ${replyOfReplyCount} Replies
                                            </div>`;
                    displayReplyOfReply += `<div class="d-flex mb-2">
                                                    ${replyOf.userImageUrl ? `<img src="${replyOf.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                            : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${replyOf.userName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                                    <ul class="list-unstyled overflow-hidden px-1">
                                                        <li>
                                                            <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                                                <small class="fw-bold">${replyOf.userName.charAt(0).toUpperCase() + replyOf.userName.slice(1) + ' ' + replyOf.lastName.charAt(0).toUpperCase() + replyOf.lastName.slice(1)}</small>
                                                                <p class="mb-1 small">${replyOf.message}</p>
                                                            </div>
                                                            <div class="d-flex justify-content-between align-items-center mb-1">
                                                                <span class="text-muted small lh-sm flex-shrink-0 me-2">${replyOfReplyTime}</span>
                                                                <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                                    <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                                                </div>
                                                                </div>
                                                        </li>
                                                    </ul>
                                                </div>`;
                });
            }
            const repliesTime = dateProcessing(data.sentOn);
            return `<div class="d-flex mb-2">
                                    ${data.userImageUrl ? `<img src="${data.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                    : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                    <ul class="list-unstyled overflow-hidden">
                                        <li>
                                            <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                            <small class="fw-bold">${data.userName.charAt(0).toUpperCase() + data.userName.slice(1) + ' ' + data.lastName.charAt(0).toUpperCase() + data.lastName.slice(1)}</small>
                                            <p class="mb-1 small">${data.message}</p>
                                            </div>
                                            <div class="d-flex justify-content-between align-items-center mb-1">
                                                <span class="text-muted small lh-sm flex-shrink-0 me-2">${repliesTime}</span>
                                                <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                                    <button class="btn btn-sm p-0 text-muted lh-sm">Like</button>
                                                    <button class="btn btn-sm p-0 text-muted lh-sm" data-action="ReplyOfReplyComment" data-id="${data.id}" id="replyOfReplyBtn-${data.id}">Reply</button>
                                                </div>
                                            </div>
                                        </li>
                                        <li>
                                            <div class="collapse mt-3 mb-4" id="replyOfReplyView-${data.id}">
                                                <form id="replyOfReplyForm-${data.id}" action="Home/SendReplyOfReply" data-action="ReplyOfReplyForm" data-id="${data.id}" method="post" enctype="multipart/form-data">
                                                    <div class="d-flex" style="height: 12px;">
                                                        <input type="hidden" name="ReplyId" value="${data.id}" />
                                                        <input type="hidden" name="UserName" value="${loggedInUserName}" />
                                                        <input type="hidden" name="UserImageUrl" value="${loggedInUserProfile}" />
                                                        <input type="hidden" name="LastName" value="${loggedInLastName}" />
                                                        ${loggedInUserProfile ? `<img src="${loggedInUserProfile}" class="rounded-circle me-2" style="width: 36px; height: 36px;">`
                    : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 36px; height: 36px;">${loggedInUserName.charAt(0).toUpperCase() ?? "?"}</div>`}
                                                            <div class="input-group me-2" data-post-id="${data.id}">
                                                                <textarea name="Message" data-action="ReplyOfReplyInput" data-id="${data.id}" id="replyOfCommentInput-${data.id}" class="form-control form-control-sm rounded-pill flex-grow-1"
                                                                        placeholder="Write a reply..." autocomplete="off" style=" height: 20px; resize: none; overflow-y: hidden;"></textarea>
                                                                <button type="submit" id="replyOfCommentButton-${data.id}" class="btn d-none btn-primary btn-sm rounded-pill ms-2 px-3">
                                                                    <i class="bi bi-send"></i>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </form>
                                                </div>
                                        </li>
                                        <li>
                                            ${viewRepliesOfBtn}
                                            <div class="collapse mt-1" id="replyOfView-${data.id}">
                                                ${displayReplyOfReply}
                                            </div>
                                            <div id="repliesOfReplyObserver-${data.id}"></div>
                                        </li>
                                    </ul>
                                </div>`;
        }).join("");
        document.getElementById(`replyView-${commentId}`).insertAdjacentHTML("beforeend", repliesDisplayer);

    } catch (error) {
        const displayError = document.getElementById(`replyView-${commentId}`)
        displayError.insertAdjacentHTML("beforeend", `<div class="text-center">
                                                            <div class="display-1 text-muted">
                                                                <i class="bi bi-exclamation-triangle text-danger"></i>
                                                            </div>
                                                            <p class="text-muted">Failed to load more replies. </p>
                                                            <h5>Technical Issue!<br />We currently attending to the issue.</h5>
                                                            <p class="text-muted">Please refresh or try again later. </p>
                                                            <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                                                                <i class="bi bi-plus-circle me-2"></i>Refresh
                                                            </button>
                                                        </div>`);
    }
}


async function loadMoreRepliesofReplies(replyId, pageCount) {
    try {
        const results = await PostsApiRequest.getRepliesOfReply(replyId, pageSize, pageCount);
        const res = results.data;
        let displayReplyOfReply = "";
        displayReplyOfReply = res.map(replyOf => {
            const replyOfReplyTime = dateProcessing(replyOf.sentOn);
            return `<div class="d-flex mb-2">
                            ${replyOf.userImageUrl ? `<img src="${replyOf.userImageUrl}" class="rounded-circle me-2" style="width: 32px; height: 32px;">`
                    : `<div class="avatar rounded-circle me-2 bg-primary text-white" style="width: 32px; height: 32px;">${replyOf.userName.charAt(0).toUpperCase() ?? "?"}</div>`}
                            <ul class="list-unstyled overflow-hidden px-1">
                                <li>
                                    <div class="bg-light rounded p-2 flex-grow-1 text-break gap-2">
                                        <small class="fw-bold">${replyOf.userName.charAt(0).toUpperCase() + replyOf.userName.slice(1) + ' ' + replyOf.lastName.charAt(0).toUpperCase() + replyOf.lastName.slice(1)}</small>
                                        <p class="mb-1 small">${replyOf.message}</p>
                                    </div>
                                    <div class="d-flex justify-content-between align-items-center mb-1">
                                        <span class="text-muted small lh-sm flex-shrink-0 me-2">${replyOfReplyTime}</span>
                                        <div class="ms-auto d-flex align-items-center gap-1 pe-2 flex-shrink-0">
                                            <button class="btn btn-sm p-0 text-muted lh-sm"> Like</button>
                                        </div>
                                        </div>
                                </li>
                            </ul>
                        </div>`;
        }).join("");
        document.getElementById(`replyOfView-${replyId}`).insertAdjacentHTML("beforeend", displayReplyOfReply);
    } catch (error) {
        const errorDisplay = document.getElementById(`replyOfView-${replyId}`);
        errorDisplay.insertAdjacentHTML("beforeend", `<div class="text-center">
                                                            <div class="display-1 text-muted">
                                                                <i class="bi bi-exclamation-triangle text-danger"></i>
                                                            </div>
                                                            <p class="text-muted">Failed to load more replies. </p>
                                                            <h5>Technical Issue!<br />We currently attending to the issue.</h5>
                                                            <p class="text-muted">Please refresh or try again later. </p>
                                                            <button class="btn btn-primary btn-sm action-btn" onclick="window.location.reload();">
                                                                <i class="bi bi-plus-circle me-2"></i>Refresh
                                                            </button>
                                                        </div>`);
    }
}





let activeToast = "";
let activeInterval = "";
function rateLimitingError(retryTime) {
    if (activeToast) {
        clearInterval(activeInterval);
        toastr.clear(activeToast);
        activeToast = null;
    }
    let remainingSec = retryTime;

    toastr.options = {
        "closeButton": true,
        "positionClass": "toast-top-right",
        "timeOut": "0"
    };

    activeToast = toastr.error(`Too many requests. Try again in ${remainingSec} sec.`);

    activeInterval = setInterval(() => {
        remainingSec--;
        if (remainingSec <= 0) {
            clearInterval(activeInterval);
            activeInterval = "";
            activeToast = "";
            toastr.clear();
            return toastr.success("You can try again now.", "", { timeOut: 7000 });
        }
        activeToast.find('.toast-message').text(`Too many requests. Try again in ${remainingSec} sec.`);
    }, 1000);
}

document.getElementById("imageInput").addEventListener("change", function (e) {
    const previewContainer = document.getElementById('imagePreviewContainer');
    const preview = document.getElementById('imagePreview');

    if (e.target.files && e.target.files[0]) {
        const reader = new FileReader();

        reader.onload = (e) => {
            preview.src = e.target.result;
            document.getElementById('imagePic').value = e.target.result;
            previewContainer.style.display = 'block';
        };

        reader.readAsDataURL(e.target.files[0]);
    }
    const buttonColours = document.getElementById("mainButton");
    buttonColours.style.display = 'none';
    document.getElementById('imagePreview').value = e;
});


function clearImage() {
    document.getElementById('imagePreviewContainer').style.display = 'none';
    document.getElementById('imageInput').value = "";
    document.getElementById("mainButton").style.display = 'block';
}

function dateProcessing(unformattedDate) {
    let timeFormat = "";
    const utcDate = new Date(unformattedDate);
    const nowSA = new Date(new Date().toLocaleString("en-US", {
        timeZone: "Africa/Johannesburg"
    }));
    const sentOnSA = new Date(utcDate.toLocaleString("en-US", {
        timeZone: "Africa/Johannesburg"
    }));
    const diffMs = nowSA - sentOnSA;
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffWeeks = Math.floor(diffDays / 7);
    const diffMonths = Math.floor(diffDays / 30);
    const diffYears = Math.floor(diffDays / 365);

    if (diffSeconds < 60) {
        timeFormat = "just now";
    }
    else if (diffMinutes < 60) {
        timeFormat = `${diffMinutes}m`;
    }
    else if (diffHours < 24) {
        timeFormat = `${diffHours}h`;
    }
    else if (diffDays < 7) {
        timeFormat = `${diffDays}d`;
    }
    else if (diffWeeks < 5) {
        timeFormat = `${diffWeeks}w`;
    }
    else if (diffMonths <= 12) {
        timeFormat = `${diffMonths}mo`;
    }
    else if (diffYears <= 2) {
        timeFormat = `${diffYears}y`;
    }
    else {
        timeFormat = sentOnSA.toLocaleDateString();
    }

    return timeFormat;
} 
