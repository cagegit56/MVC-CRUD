using Microsoft.Extensions.Caching.Memory;

namespace Mvc_CRUD.Services;

public class LiveChatService : ILiveChatService
{
    private readonly IMemoryCache _cache;

    public LiveChatService(IMemoryCache cache)
    {
        _cache = cache ?? throw new ArgumentNullException(nameof(cache));
    }

    public bool IsLiveChat { get; set; } = false;

    public bool GetLiveChat(string userId) => _cache.TryGetValue($"LiveChatStatus-{userId}", out bool chatStatus) ? chatStatus : false;

    public void SetLiveChat(string userId) => _cache.Set($"LiveChatStatus-{userId}", true);

    public void RemoveLiveChat(string userId) => _cache.Remove($"LiveChatStatus-{userId}");
}
