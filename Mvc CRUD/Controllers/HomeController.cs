using MediatR;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.OpenIdConnect;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Mvc_CRUD.CQRS.Commands;
using Mvc_CRUD.CQRS.Queries;
using Mvc_CRUD.Dto;
using Mvc_CRUD.Models;
using Mvc_CRUD.Pagination;
using Mvc_CRUD.Services;
using System.Diagnostics;

namespace Mvc_CRUD.Controllers
{
    public class HomeController : Controller
    {
        private readonly ICurrentUserProfile _currentUser;
        private readonly IMediator _mediator;
        public HomeController(ICurrentUserProfile currentUser, IMediator mediator)
        {
            _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
            _mediator = mediator;
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> Index([FromQuery] PaginationFilter pgFilter, string filter)
        {
            var res = await _mediator.Send(new GetAllPostsQuery(pgFilter));
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest") return Json(res);
            return View(res);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreatePost(Posts model, IFormFile postImage)
        {
            var res = await _mediator.Send(new CreatePostCommand(model,postImage));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Successfully created a new post." });
        }

        [HttpPost]
        [Authorize]
        [EnableRateLimiting("RateLimitPolicy")]
        public async Task<IActionResult> LikePost(int postId)
        {
            var res = await _mediator.Send(new LikeCommand(postId));
            if (!res.success) return Json(new { success = false, message = res.error });
            return Json(new { success = true, message = "Successfully Liked" });
        }

        [HttpPut]
        [Authorize]
        [EnableRateLimiting("RateLimitPolicy")]
        public async Task<IActionResult> UnlikePost(int postId)
        {
            var res = await _mediator.Send(new UnlikePostCommand(postId));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Successfully unliked." });
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetComments(int postId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetCommentsQuery(postId, pgFilter));
            return Json(res);
        }


        [HttpGet]
        [Authorize]
        public async Task<IActionResult> CommentReplies(int commentId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetCommentsRepliesQuery(commentId, pgFilter));
            return Json(res);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> Replies(int replyId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetRepliesOfReplyQuery(replyId, pgFilter));
            return Json(res);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> SendComment(Comments model)
        {
            var res = await _mediator.Send(new SendCommentCommand(model));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Sent Successfully." });
        }

        [HttpPost]
        [Authorize]
        [EnableRateLimiting("RateLimitPolicy")]
        public async Task<IActionResult> SendReplyComment(CommentsReply model)
        {
            var res = await _mediator.Send(new SendReplyCommand(model));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Sent Successfully." });
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> SendReplyOfReply(ReplyOfReply model)
        {
            var res = await _mediator.Send(new SendReplyOfReplyCommand(model));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Sent Successfully." });
        }
      

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> AdminPortal([FromQuery] PaginationFilter pgFilter, string filter)
        {
            var res = await _mediator.Send(new GetAllQuery(pgFilter, filter));
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest") return Json(res);
            return View(res);
        }    

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> Chats(PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetChatsQuery(pgFilter));
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest") return Json(res);
            return View(res);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetAllChats(string userId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetAllChatsQuery(userId, pgFilter));
            return Json(res);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> SendMessage(Chat model)
        {
            //var res = await _mediator.Send(new SendMessageCommand(model));
            //if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Message Successfully sent" });
            //return Json(new { success = false, message = "hiiiii" });
        }

        [Authorize]
        [HttpPost]
        public async Task<IActionResult> ConvertMessageToSeen(string userId)
        {
            var res = await _mediator.Send(new  ConvertMessageToSeenCommand(userId));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Success" });
        }

        [Authorize]
        [HttpGet]
        public async Task<IActionResult> friendRequests([FromQuery] PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new FriendRequestQuery(pgFilter));
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest") return Json(res.Value);
            return View(res.Value);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> SendFriendRequest(FriendRequest model)
        {
            var res = await _mediator.Send(new SendFriendRequestCommand(model));
            if (!res.IsSuccess) return Json(new { success = false, message = res});
            return Json(new { success = true, message = "Friend Request Successfully Sent" });
        }

        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetAllSentRequest(PaginationFilter filter)
        {
            var res = await _mediator.Send(new GetAllSentRequestQuery(filter));
            return Json(res.Value);
        }  

        [Authorize]
        [HttpGet]
        public async Task<IActionResult> RecievedFriendRequest(PaginationFilter filter)
        {
            var res = await _mediator.Send(new ReceivedFriendRequestQuery(filter));
            return Json(res.Value);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> AcceptRequest(Friends model)
        {
            //if (!ModelState.IsValid) return BadRequest(ModelState);
            var res = await _mediator.Send(new AddFriendCommand(model));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Successfully Accepted" });
        }

        [Authorize]
        [HttpPut]
        public async Task<IActionResult> RejectRequest(string friendUserId)
        {
            var res = await _mediator.Send(new RejectRequestCommand(friendUserId));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "SuccessFully rejected." });
        }

        [Authorize]
        [HttpPost]
        public async Task<IActionResult> BlockUser(BlockedUsers model)
        {
            var res = await _mediator.Send(new BlockUserCommand(model));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Successfully blocked."});
        }               

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> Gallery(IFormFile photo)
        {
            var res = await _mediator.Send(new GalleryCommand(photo));
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Successful saved" });
        }

        [HttpGet]
        [Authorize]
        public IActionResult GetUserProfileInfo()
        {
            return Json(_currentUser.UserProfileObj);
        }

        [HttpGet]
        [Authorize]
        public IActionResult UserProfile()
        {
            return View(_currentUser.UserProfileObj);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> ExternalUserProfile(string userId)
        {
            var res = await _mediator.Send(new GetExternalUserProfileQuery(userId));
            return View(res);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> ExternalUsersPosts(string userId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetExternalUsersPostsQuery(userId, pgFilter));
            return Json(res);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> ExternalUsersMessages(string userId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetExternalUserMessagesQuery(userId, pgFilter));
            return Json(res);
        }

        [HttpGet]
        [Authorize]
        public IActionResult UpdateUserProfile()
        {
            return View(_currentUser.UserProfileObj);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> UpdateUserProfile(UserProfile model, string tabInfo)
        {
            var res = await _mediator.Send(new UpdateUserProfileCommand(model, tabInfo));
            if (!res.IsSuccess) return Json(new { success = false, messsage = res });
            return Json(new { success = true, message = "Successfully updated user info." });
        }

        [HttpPatch]
        [Authorize]
        public async Task<IActionResult> UpdateProfilePicture(IFormFile profileImage)
        {
            var res = await _mediator.Send(new UpdateProfilePictureCommand(profileImage));
            if (!res.IsSuccess) return Json(new { success = false, message = res});
            return Json(new { success = true, message = "Successful updated profile picture"}); 
        }

        [HttpPatch]
        [Authorize]
        public async Task<IActionResult> RemoveProfilePicture()
        {
            var res = await _mediator.Send(new RemoveProfilePictureCommand());
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Successful updated profile picture" });
        }

        [HttpPatch]
        [Authorize]
        public async Task<IActionResult> UpdateCoverPicture(IFormFile coverImage)
        {
            var res = await _mediator.Send(new UpdateCoverPictureCommand(coverImage));
            if (!res.IsSuccess) return Json(new { success = false, message = res});
            return Json(new { success = true, message = "Sucessfully updated cover image."});
        }

        [HttpPatch]
        [Authorize]
        public async Task<IActionResult> RemoveCoverPicture()
        {
            var res = await _mediator.Send(new RemoveCoverPicureCommand());
            if (!res.IsSuccess) return Json(new { success = false, message = res });
            return Json(new { success = true, message = "Sucessfully updated cover image." });
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> UserPosts(PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetCurrentUserPostsQuery(pgFilter));
            return Json(res);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetUserPostComments(int postId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetCurrentUserPostCommentsQuery(postId, pgFilter));
            return Json(res);
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GalleryPictures(string userId, PaginationFilter pgFilter)
        {
            var res = await _mediator.Send(new GetGalleryImagesQuery(userId, pgFilter));
            return Json(res);
        }

        // ********Move this to cqrs so admin can send/delete a message to anyone *************
        //[HttpGet]
        //[Authorize]
        //public async Task<IActionResult> AddData(int? Id)
        //{
        //    if (Id.HasValue && Id.Value > 0)
        //    {
        //        var res = await _context.Chats.SingleOrDefaultAsync(x => x.Id == Id);
        //        return View(res);
        //    }
        //    return View(new Chat());
        //}

        //[HttpPost]
        //[Authorize]
        //public async Task<IActionResult> AddData(Chat model)
        //{
        //    if (ModelState.IsValid)
        //    {
        //        if (model.Id == 0)
        //        {
        //            await _context.Chats.AddAsync(model);
        //        }
        //        else
        //        {
        //            _context.Chats.Update(model);
        //        }
        //        await _context.SaveChangesAsync();
        //        return RedirectToAction("Index");
        //    }

        //    if (Request.Headers["X-Requested-With"] == "XMLHttpRequest") return Json(model);
        //    return View(model);
        //}

        //[Authorize]
        //public async Task<IActionResult> DeleteData(int Id)
        //{
        //    var rec = await _context.Chats.FirstOrDefaultAsync(x => x.Id == Id);
        //    if (rec != null)
        //        _context.Chats.Remove(rec);
        //    await _context.SaveChangesAsync();
        //    TempData["Message"] = "Deleted record Successfully!";
        //    return Json(new { success = true, message = "Deleted successfully", id = Id });
        //}

        // *************Get current user's token************
        //var accessToken = await HttpContext.GetTokenAsync("access_token");
        //Console.WriteLine(accessToken);

        public IActionResult Logout()
        {
            return SignOut(
                new AuthenticationProperties
                {
                    RedirectUri = Url.Action("Index", "Home")
                },
                OpenIdConnectDefaults.AuthenticationScheme,
                CookieAuthenticationDefaults.AuthenticationScheme);
        }

        [Authorize]
        public IActionResult Privacy()
        {
            return View();
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
