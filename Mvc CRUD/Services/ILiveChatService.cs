namespace Mvc_CRUD.Services;

public interface ILiveChatService
{
    void SetLiveChat(string userId);
    bool GetLiveChat(string userId);
    void RemoveLiveChat(string userId);
}
