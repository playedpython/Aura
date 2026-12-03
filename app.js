// Load Cursive Google Font for Instagram-style logo
if (!document.getElementById('aura-cursive-font')) {
  const fontLink = document.createElement('link');
  fontLink.id = 'aura-cursive-font';
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Grand+Hotel&display=swap';
  document.head.appendChild(fontLink);
}

const { useState, useEffect } = React;
const SUPABASE_URL = 'https://dkyrvymlaclhvxwxfrxj.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRreXJ2eW1sYWNsaHZ4d3hmcnhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyNzU1NzksImV4cCI6MjA5Njg1MTU3OX0.NUkMTiWDVaJm4glYLU4f1TfBAXcoXkjncMNJ-Of32bM';
const mySupabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const INFO_PAGES_DATA = {
  credits: {
    title: "Credits",
    text: `Aura Social was created, designed, and coded by Devon Pratt.\n\nSpecial thanks to everyone testing and supporting the app!\nInstagram: @red_devon_11`
  },
  tos: {
    title: "Terms of Service",
    text: `Welcome to Aura Social! By using this website, you agree to the following rules:\n\n1. Be respectful to other users.\n2. Do not post spam, harmful, or illegal content.\n3. Accounts that break the rules may be suspended or banned.\n\nLast updated: November 2026`
  }
};

window.App = function() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authMode, setAuthMode] = useState('menu');
  const [username, setUsername] = useState('');
  
  // Auth inputs
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupDob, setSignupDob] = useState('');
  const [signupBio, setSignupBio] = useState('');
  const [signupAvatarFile, setSignupAvatarFile] = useState(null);

  // Navigation & View States
  const [viewMode, setViewMode] = useState('feed');
  const [profileTab, setProfileTab] = useState('posts');
  const [activeProfileUsername, setActiveProfileUsername] = useState('');
  const [activeProfileAvatar, setActiveProfileAvatar] = useState(null);
  const [activeProfileColor, setActiveProfileColor] = useState('#0095f6');
  const [activeProfileBio, setActiveProfileBio] = useState('');
  const [activeProfileDob, setActiveProfileDob] = useState('');
  
  // Data States
  const [posts, setPosts] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [followingList, setFollowingList] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);

  // UI & Active Elements
  const [userAvatar, setUserAvatar] = useState(null);
  const [userBio, setUserBio] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedSinglePost, setFocusedSinglePost] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [activeCommentPost, setActiveCommentPost] = useState(null);

  // Modals & Drawers
  const [showPostModal, setShowPostModal] = useState(false);
  const [showSideMenu, setShowSideMenu] = useState(false);
  
  // Post Creation & Live Music Picker States
  const [newPostText, setNewPostText] = useState('');
  const [selectedMediaFiles, setSelectedMediaFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  
  // Reel Music States
  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const [musicSearchQuery, setMusicSearchQuery] = useState('');
  const [youtubeMusicResults, setYoutubeMusicResults] = useState([]);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [isSearchingMusic, setIsSearchingMusic] = useState(false);

  // Auto Login Check
  useEffect(() => {
    const savedName = localStorage.getItem('feed_username');
    if (savedName) {
      setUsername(savedName);
      setIsLoggedIn(true);
      fetchProfilesData(savedName);
    }
  }, []);

  const fetchAllData = async () => {
    if (!username) return;
    await Promise.all([
      fetchPosts(),
      fetchProfilesData(),
      fetchFollows(),
      fetchNotifications()
    ]);
  };

  useEffect(() => {
    if (isLoggedIn && username) {
      fetchAllData();
    }
  }, [isLoggedIn, username]);

  // Realtime Subscriptions
  useEffect(() => {
    if (!isLoggedIn || !username) return;

    const postsChannel = mySupabase
      .channel('realtime:posts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => {
        fetchPosts();
      })
      .subscribe();

    const profilesChannel = mySupabase
      .channel('realtime:profiles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchProfilesData();
      })
      .subscribe();

    return () => {
      mySupabase.removeChannel(postsChannel);
      mySupabase.removeChannel(profilesChannel);
    };
  }, [isLoggedIn, username]);

  // Database Queries
  const fetchPosts = async () => {
    const { data, error } = await mySupabase.from('posts').select('*').order('created_at', { ascending: false });
    if (!error && data) setPosts(data);
  };

  const fetchProfilesData = async (currentName = username) => {
    const { data, error } = await mySupabase.from('profiles').select('*');
    if (!error && data) {
      setProfiles(data);
      const me = data.find(p => p.username === (currentName || username));
      if (me) {
        setUserAvatar(me.avatar_url || null);
        setUserBio(me.bio || '');
        setSavedPosts((me.saved_posts || []).map(String));
      }
    }
  };

  const fetchFollows = async () => {
    const { data, error } = await mySupabase.from('follows').select('following').eq('follower', username);
    if (!error && data) {
      setFollowingList(data.map(f => f.following));
    }
  };

  const fetchNotifications = async () => {
    setNotificationsList([
      { id: 1, username: 'aura', text: 'Welcome to Aura Network!', time: 'Just now' }
    ]);
  };

  const getUserAvatarUrl = (uname) => {
    const p = profiles.find(item => item.username === uname);
    return p ? p.avatar_url : null;
  };

  // Check Verification Status & Render Blue Badge
  const isUserVerified = (uname) => {
    const p = profiles.find(item => item.username === uname);
    return Boolean(p && p.is_verified);
  };

  const renderVerifiedBadge = (uname, size = '14px') => {
    if (!isUserVerified(uname)) return null;
    return React.createElement('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: '#0095f6',
      style: { display: 'inline-block', verticalAlign: 'middle', marginLeft: '4px', flexShrink: 0 },
      title: 'Verified'
    },
      React.createElement('path', {
        d: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z'
      })
    );
  };

  // Live Music Search Integration
  const searchYouTubeMusic = async (query) => {
    if (!query.trim()) return;
    setIsSearchingMusic(true);
    try {
      const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=15`);
      const data = await response.json();
      const tracks = (data.results || []).map(item => ({
        id: item.trackId,
        title: item.trackName,
        artist: item.artistName,
        previewUrl: item.previewUrl,
        artwork: item.artworkUrl100
      }));
      setYoutubeMusicResults(tracks);
    } catch (err) {
      console.error('Music search error:', err);
    } finally {
      setIsSearchingMusic(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const cleanName = loginUsername.trim().toLowerCase().replace(/\s+/g, '');
    const cleanPass = loginPassword.trim();

    if (!cleanName || !cleanPass) {
      alert('Please enter both a username and password.');
      return;
    }
    
    const { data: existing, error } = await mySupabase
      .from('profiles')
      .select('*')
      .eq('username', cleanName)
      .single();

    if (error || !existing) {
      alert('Account not found. Please check your username or sign up.');
      return;
    }

    if (existing.password && existing.password !== cleanPass) {
      alert('Incorrect password!');
      return;
    }

    localStorage.setItem('feed_username', cleanName);
    setUsername(cleanName);
    setIsLoggedIn(true);
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    const cleanName = signupUsername.trim().toLowerCase().replace(/\s+/g, '');
    const cleanPass = signupPassword.trim();
    const cleanDob = signupDob.trim();

    if (!cleanName || !cleanPass || !cleanDob) {
      alert('Please fill out all required fields: Username, Password, and Date of Birth.');
      return;
    }

    const { data: existing } = await mySupabase
      .from('profiles')
      .select('*')
      .eq('username', cleanName)
      .single();

    if (existing) {
      alert('Username is already taken. Please pick another one or log in.');
      return;
    }

    let avatarUrl = null;
    if (signupAvatarFile) {
      const fileExt = signupAvatarFile.name.split('.').pop();
      const fileName = `pfp-${cleanName}-${Date.now()}.${fileExt}`;
      const { error: uploadErr } = await mySupabase.storage.from('media').upload(fileName, signupAvatarFile);
      if (!uploadErr) {
        avatarUrl = mySupabase.storage.from('media').getPublicUrl(fileName).data.publicUrl;
      }
    }

    const { error: insertErr } = await mySupabase.from('profiles').insert([{
      username: cleanName,
      password: cleanPass,
      dob: cleanDob,
      bio: signupBio.trim(),
      avatar_url: avatarUrl,
      saved_posts: [],
      is_verified: false
    }]);

    if (insertErr) {
      alert('Signup failed: ' + insertErr.message);
      return;
    }
    
    localStorage.setItem('feed_username', cleanName);
    setUsername(cleanName);
    setIsLoggedIn(true);
  };

  const handlePostSubmit = async () => {
    if (!newPostText.trim() && selectedMediaFiles.length === 0) return;
    setUploading(true);

    try {
      let mediaUrls = [];
      let isVideoPost = false;

      for (let file of selectedMediaFiles) {
        if (file.type.startsWith('video/')) {
          isVideoPost = true;
        }
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random()}.${fileExt}`;
        const { error: uploadErr } = await mySupabase.storage.from('media').upload(fileName, file);
        if (uploadErr) {
          alert('Storage Upload Error: ' + uploadErr.message);
          setUploading(false);
          return;
        }
        const publicUrl = mySupabase.storage.from('media').getPublicUrl(fileName).data.publicUrl;
        mediaUrls.push(publicUrl);
      }

      const { error } = await mySupabase.from('posts').insert([{
        username: username,
        content: newPostText,
        image_urls: mediaUrls,
        is_reel: isVideoPost,
        music_track: selectedTrack ? `${selectedTrack.title} - ${selectedTrack.artist}` : null,
        likes: [],
        comments: []
      }]);

      if (error) {
        alert('Database Insert Error: ' + error.message);
        setUploading(false);
        return;
      }

      setNewPostText('');
      setSelectedMediaFiles([]);
      setSelectedTrack(null);
      setShowPostModal(false);
      fetchPosts();
    } catch (err) {
      alert('Unexpected error: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const toggleLike = async (postId, currentLikes = []) => {
    const likesArr = Array.isArray(currentLikes) ? currentLikes : [];
    const hasLiked = likesArr.includes(username);
    const updatedLikes = hasLiked ? likesArr.filter(u => u !== username) : [...likesArr, username];
    await mySupabase.from('posts').update({ likes: updatedLikes }).eq('id', postId);
    fetchPosts();
  };

  const toggleSavePost = async (postId) => {
    const idStr = String(postId);
    const currentSaved = (savedPosts || []).map(String);
    const isSaved = currentSaved.includes(idStr);
    const updatedSaved = isSaved ? currentSaved.filter(id => id !== idStr) : [...currentSaved, idStr];
    
    setSavedPosts(updatedSaved);
    await mySupabase.from('profiles').update({ saved_posts: updatedSaved }).eq('username', username);
  };

  const handleCommentSubmit = async (e, postId, currentComments = []) => {
    e.preventDefault();
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    const newComment = { id: Date.now(), username, content: text.trim(), created_at: 'Just now' };
    const updatedComments = [...(Array.isArray(currentComments) ? currentComments : []), newComment];
    
    await mySupabase.from('posts').update({ comments: updatedComments }).eq('id', postId);
    setCommentInputs(p => ({ ...p, [postId]: '' }));
    fetchPosts();
  };

  const toggleFollowUser = async (targetUser) => {
    if (followingList.includes(targetUser)) {
      await mySupabase.from('follows').delete().eq('follower', username).eq('following', targetUser);
    } else {
      await mySupabase.from('follows').insert([{ follower: username, following: targetUser }]);
    }
    fetchFollows();
  };

  const openProfileView = (targetUsername) => {
    const target = profiles.find(p => p.username === targetUsername) || {};
    setActiveProfileUsername(targetUsername);
    setActiveProfileAvatar(target.avatar_url || null);
    setActiveProfileColor(target.avatar_color || '#0095f6');
    setActiveProfileBio(target.bio || '');
    setActiveProfileDob(target.dob || '');
    setViewMode('profile');
    setFocusedSinglePost(null);
  };

  const renderAvatar = (uname, url, color = '#0095f6', size = '32px') => {
    if (url) {
      return React.createElement('img', { src: url, style: { width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 } });
    }
    return React.createElement('div', { style: { width: size, height: size, borderRadius: '50%', backgroundColor: color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '600', fontSize: parseInt(size)/2.5 + 'px', flexShrink: 0 } }, (uname || 'U').charAt(0).toUpperCase());
  };

  // Auth Screens
  if (!isLoggedIn) {
    return React.createElement('div', { style: { minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fafafa', padding: '20px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' } },
      React.createElement('div', { style: { backgroundColor: '#ffffff', border: '1px solid #dbdbdb', padding: '36px 30px', borderRadius: '12px', width: '100%', maxWidth: '350px', textAlign: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' } },
        React.createElement('h1', { style: { fontSize: '46px', fontFamily: "'Grand Hotel', cursive", fontWeight: 'normal', marginBottom: '2px', color: '#000000', userSelect: 'none' } }, 'Aura'),
        React.createElement('p', { style: { fontSize: '12px', color: '#737373', marginBottom: '24px', fontWeight: '400' } }, 'the non brainrot social media'),
        
        authMode === 'menu' && React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          React.createElement('button', { onClick: () => setAuthMode('loginForm'), style: { backgroundColor: '#0095f6', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '14px', width: '100%' } }, 'Log In'),
          React.createElement('button', { onClick: () => setAuthMode('signupForm'), style: { backgroundColor: '#ffffff', color: '#0095f6', border: '1px solid #0095f6', padding: '10px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '14px', width: '100%' } }, 'Sign Up')
        ),

        authMode === 'loginForm' && React.createElement('form', { onSubmit: handleLoginSubmit, style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          React.createElement('input', { type: 'text', placeholder: 'Username', value: loginUsername, onChange: e => setLoginUsername(e.target.value), style: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', backgroundColor: '#fafafa', fontSize: '14px', outline: 'none' } }),
          React.createElement('input', { type: 'password', placeholder: 'Password', value: loginPassword, onChange: e => setLoginPassword(e.target.value), style: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', backgroundColor: '#fafafa', fontSize: '14px', outline: 'none' } }),
          React.createElement('button', { type: 'submit', style: { backgroundColor: '#0095f6', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '14px', marginTop: '4px' } }, 'Log In'),
          React.createElement('button', { type: 'button', onClick: () => setAuthMode('menu'), style: { backgroundColor: 'transparent', color: '#737373', border: 'none', padding: '6px', cursor: 'pointer', fontSize: '13px' } }, 'Back')
        ),

        authMode === 'signupForm' && React.createElement('form', { onSubmit: handleSignupSubmit, style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          React.createElement('input', { type: 'text', placeholder: 'Username', value: signupUsername, onChange: e => setSignupUsername(e.target.value), style: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', backgroundColor: '#fafafa', fontSize: '14px', outline: 'none' } }),
          React.createElement('input', { type: 'password', placeholder: 'Password', value: signupPassword, onChange: e => setSignupPassword(e.target.value), style: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', backgroundColor: '#fafafa', fontSize: '14px', outline: 'none' } }),
          React.createElement('input', { type: 'date', value: signupDob, onChange: e => setSignupDob(e.target.value), style: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', backgroundColor: '#efefef', fontSize: '14px', outline: 'none', color: '#737373' } }),
          React.createElement('input', { type: 'text', placeholder: 'Bio (Optional)', value: signupBio, onChange: e => setSignupBio(e.target.value), style: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', backgroundColor: '#fafafa', fontSize: '14px', outline: 'none' } }),
          React.createElement('div', { style: { textAlign: 'left', fontSize: '12px', color: '#737373', marginTop: '4px' } },
            'Profile Picture (Optional File):',
            React.createElement('input', { type: 'file', accept: 'image/*', onChange: e => setSignupAvatarFile(e.target.files[0]), style: { display: 'block', fontSize: '11px', marginTop: '4px' } })
          ),
          React.createElement('button', { type: 'submit', style: { backgroundColor: '#0095f6', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '14px', marginTop: '4px' } }, 'Create Account'),
          React.createElement('button', { type: 'button', onClick: () => setAuthMode('menu'), style: { backgroundColor: 'transparent', color: '#737373', border: 'none', padding: '6px', cursor: 'pointer', fontSize: '13px' } }, 'Back')
        )
      )
    );
  }

  const filteredSearchUsers = profiles.filter(p => p.username.toLowerCase().includes(searchQuery.toLowerCase()) || (p.bio && p.bio.toLowerCase().includes(searchQuery.toLowerCase())));
  const myPosts = posts.filter(p => p.username === (activeProfileUsername || username));
  const savedPostsList = posts.filter(p => (savedPosts || []).map(String).includes(String(p.id)));
  const displayedGridPosts = profileTab === 'posts' ? myPosts : savedPostsList;
  const reelsList = posts.filter(p => p.is_reel || (p.image_urls && p.image_urls.some(url => url.endsWith('.mp4') || url.endsWith('.mov') || url.includes('video'))));
  const currentProfileName = activeProfileUsername || username;

  return React.createElement('div', { style: { backgroundColor: '#ffffff', minHeight: '100vh', paddingBottom: '70px', maxWidth: '470px', margin: '0 auto', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' } },
    
    // Top Bar Header
    React.createElement('header', { style: { position: 'sticky', top: 0, backgroundColor: '#ffffff', borderBottom: '1px solid #dbdbdb', padding: '8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 40 } },
      React.createElement('h1', { 
        onClick: () => { setViewMode('feed'); setFocusedSinglePost(null); }, 
        style: { fontSize: '32px', fontFamily: "'Grand Hotel', cursive", fontWeight: 'normal', cursor: 'pointer', margin: 0, userSelect: 'none', color: '#000000' } 
      }, 'Aura'),
      
      React.createElement('div', { style: { display: 'flex', gap: '14px', alignItems: 'center' } },
        React.createElement('button', { onClick: () => { setViewMode('notifications'); setFocusedSinglePost(null); }, style: { background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' } },
          React.createElement('svg', { width: '22', height: '22', viewBox: '0 0 24 24', fill: 'none', stroke: '#000000', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round' },
            React.createElement('path', { d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z' })
          )
        ),
        React.createElement('button', { onClick: () => setShowPostModal(true), style: { background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' } },
          React.createElement('svg', { width: '22', height: '22', viewBox: '0 0 24 24', fill: 'none', stroke: '#000000', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round' },
            React.createElement('line', { x1: '12', y1: '5', x2: '12', y2: '19' }),
            React.createElement('line', { x1: '5', y1: '12', x2: '19', y2: '12' })
          )
        ),
        React.createElement('button', { onClick: () => setShowSideMenu(true), style: { background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' } },
          React.createElement('svg', { width: '22', height: '22', viewBox: '0 0 24 24', fill: 'none', stroke: '#000000', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round' },
            React.createElement('line', { x1: '3', y1: '12', x2: '21', y2: '12' }),
            React.createElement('line', { x1: '3', y1: '6', x2: '21', y2: '6' }),
            React.createElement('line', { x1: '3', y1: '18', x2: '21', y2: '18' })
          )
        )
      )
    ),

    React.createElement('main', null,
      
      // Feed View
      viewMode === 'feed' && !focusedSinglePost && React.createElement('div', { style: { display: 'flex', flexDirection: 'column' } },
        
        // Stories Row
        React.createElement('div', { style: { display: 'flex', gap: '14px', overflowX: 'auto', padding: '12px 14px', borderBottom: '1px solid #efefef', backgroundColor: '#ffffff' } },
          profiles.map(p => React.createElement('div', { key: p.username, onClick: () => openProfileView(p.username), style: { display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', flexShrink: 0 } },
            React.createElement('div', { style: { padding: '2px', borderRadius: '50%', border: '2px solid #e1306c' } },
              renderAvatar(p.username, p.avatar_url, p.avatar_color || '#0095f6', '54px')
            ),
            React.createElement('span', { style: { fontSize: '11px', color: '#262626', marginTop: '4px', maxWidth: '60px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, p.username === username ? 'Your story' : p.username)
          ))
        ),

        posts.length === 0 ? React.createElement('div', { style: { textAlign: 'center', padding: '40px', color: '#737373' } }, 'No posts yet. Be the first to post!') :
        posts.map(post => {
          const isLiked = Array.isArray(post.likes) && post.likes.includes(username);
          const isSaved = (savedPosts || []).map(String).includes(String(post.id));
          const postAuthorAvatar = getUserAvatarUrl(post.username);

          return React.createElement('article', { key: post.id, style: { backgroundColor: '#ffffff', borderBottom: '1px solid #efefef', marginBottom: '10px' } },
            React.createElement('div', { style: { padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
              React.createElement('div', { onClick: () => openProfileView(post.username), style: { display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' } },
                renderAvatar(post.username, postAuthorAvatar, '#0095f6', '32px'),
                React.createElement('span', { style: { fontWeight: '600', fontSize: '14px', color: '#000000', display: 'flex', alignItems: 'center' } }, 
                  post.username,
                  renderVerifiedBadge(post.username, '14px')
                )
              )
            ),
            post.image_urls && post.image_urls.length > 0 && React.createElement('div', { style: { display: 'flex', overflowX: 'auto' } },
              post.image_urls.map((url, idx) => {
                const isVideo = url.endsWith('.mp4') || url.endsWith('.mov') || url.includes('video');
                if (isVideo) {
                  return React.createElement('video', { key: idx, src: url, controls: true, style: { width: '100%', maxHeight: '450px', objectFit: 'cover', background: '#000', flexShrink: 0 } });
                }
                return React.createElement('img', { key: idx, src: url, style: { width: '100%', maxHeight: '450px', objectFit: 'cover', flexShrink: 0 } });
              })
            ),
            React.createElement('div', { style: { padding: '10px 14px' } },
              post.music_track && React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#0095f6', fontWeight: '600', marginBottom: '8px' } },
                '🎵 Audio: ', post.music_track
              ),
              React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' } },
                React.createElement('div', { style: { display: 'flex', gap: '16px', alignItems: 'center' } },
                  React.createElement('button', { onClick: () => toggleLike(post.id, post.likes), style: { background: 'none', border: 'none', fontSize: '14px', fontWeight: '700', cursor: 'pointer', color: isLiked ? '#ed4956' : '#000000', padding: 0 } }, 'Like'),
                  React.createElement('button', { onClick: () => setActiveCommentPost(post), style: { background: 'none', border: 'none', fontSize: '14px', fontWeight: '700', cursor: 'pointer', color: '#000000', padding: 0 } }, 'Comment')
                ),
                React.createElement('button', { onClick: () => toggleSavePost(post.id), style: { background: 'none', border: 'none', fontSize: '14px', fontWeight: '700', color: isSaved ? '#0095f6' : '#000000', cursor: 'pointer', padding: 0 } }, 'Save')
              ),
              React.createElement('div', { style: { fontSize: '13px', fontWeight: '700', marginBottom: '4px', color: '#000000' } }, `${Array.isArray(post.likes) ? post.likes.length : 0} likes`),
              post.content && React.createElement('div', { style: { fontSize: '14px', color: '#000000', marginBottom: '4px' } },
                React.createElement('span', { onClick: () => openProfileView(post.username), style: { fontWeight: '700', marginRight: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' } }, 
                  post.username,
                  renderVerifiedBadge(post.username, '13px')
                ),
                post.content
              ),
              post.comments && post.comments.length > 0 && React.createElement('div', { onClick: () => setActiveCommentPost(post), style: { fontSize: '13px', color: '#737373', cursor: 'pointer', marginTop: '2px' } }, `View all ${post.comments.length} comments`)
            )
          );
        })
      ),

      // Single Post View (When clicked from Profile Grid)
      focusedSinglePost && React.createElement('div', { style: { backgroundColor: '#ffffff', minHeight: '100vh' } },
        React.createElement('div', { style: { padding: '12px 16px', borderBottom: '1px solid #dbdbdb', display: 'flex', alignItems: 'center', gap: '12px' } },
          React.createElement('button', { onClick: () => setFocusedSinglePost(null), style: { background: 'none', border: 'none', fontSize: '16px', fontWeight: '700', cursor: 'pointer', padding: 0 } }, '← Back'),
          React.createElement('span', { style: { fontWeight: '600', fontSize: '15px' } }, 'Post')
        ),
        (() => {
          const post = focusedSinglePost;
          const isLiked = Array.isArray(post.likes) && post.likes.includes(username);
          const isSaved = (savedPosts || []).map(String).includes(String(post.id));
          return React.createElement('article', { style: { backgroundColor: '#ffffff', borderBottom: '1px solid #efefef' } },
            React.createElement('div', { style: { padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px' } },
              renderAvatar(post.username, getUserAvatarUrl(post.username), '#0095f6', '32px'),
              React.createElement('span', { onClick: () => openProfileView(post.username), style: { fontWeight: '600', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center' } }, 
                post.username,
                renderVerifiedBadge(post.username, '14px')
              )
            ),
            post.image_urls && post.image_urls.map((url, idx) => {
              const isVideo = url.endsWith('.mp4') || url.endsWith('.mov') || url.includes('video');
              return isVideo ?
                React.createElement('video', { key: idx, src: url, controls: true, style: { width: '100%', maxHeight: '450px', objectFit: 'cover', background: '#000' } }) :
                React.createElement('img', { key: idx, src: url, style: { width: '100%', maxHeight: '450px', objectFit: 'cover' } });
            }),
            React.createElement('div', { style: { padding: '10px 14px' } },
              post.music_track && React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#0095f6', fontWeight: '600', marginBottom: '8px' } },
                '🎵 Audio: ', post.music_track
              ),
              React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' } },
                React.createElement('div', { style: { display: 'flex', gap: '16px' } },
                  React.createElement('button', { onClick: () => toggleLike(post.id, post.likes), style: { background: 'none', border: 'none', fontSize: '14px', fontWeight: '700', cursor: 'pointer', color: isLiked ? '#ed4956' : '#000', padding: 0 } }, 'Like'),
                  React.createElement('button', { onClick: () => setActiveCommentPost(post), style: { background: 'none', border: 'none', fontSize: '14px', fontWeight: '700', cursor: 'pointer', padding: 0 } }, 'Comment')
                ),
                React.createElement('button', { onClick: () => toggleSavePost(post.id), style: { background: 'none', border: 'none', fontSize: '14px', fontWeight: '700', color: isSaved ? '#0095f6' : '#000', cursor: 'pointer', padding: 0 } }, 'Save')
              ),
              React.createElement('div', { style: { fontSize: '13px', fontWeight: '700', marginBottom: '4px' } }, `${Array.isArray(post.likes) ? post.likes.length : 0} likes`),
              post.content && React.createElement('div', { style: { fontSize: '14px' } },
                React.createElement('span', { style: { fontWeight: '700', marginRight: '6px', display: 'inline-flex', alignItems: 'center' } }, 
                  post.username,
                  renderVerifiedBadge(post.username, '13px')
                ),
                post.content
              )
            )
          );
        })()
      ),

      // Reels Tab View
      viewMode === 'reels' && !focusedSinglePost && React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '20px', padding: '10px' } },
        reelsList.length === 0 ? React.createElement('div', { style: { textAlign: 'center', padding: '50px', color: '#737373' } }, 'No reels posted yet. Share a video!') :
        reelsList.map(reel => {
          const isLiked = Array.isArray(reel.likes) && reel.likes.includes(username);
          const isSaved = (savedPosts || []).map(String).includes(String(reel.id));
          const reelAvatar = getUserAvatarUrl(reel.username);

          return React.createElement('div', { key: reel.id, style: { backgroundColor: '#000', borderRadius: '12px', overflow: 'hidden', position: 'relative', minHeight: '450px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' } },
            reel.image_urls && reel.image_urls[0] && React.createElement('video', { src: reel.image_urls[0], controls: true, autoPlay: true, loop: true, muted: true, style: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' } }),
            React.createElement('div', { style: { position: 'relative', zIndex: 2, padding: '16px', background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)', color: '#fff' } },
              React.createElement('div', { onClick: () => openProfileView(reel.username), style: { display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', marginBottom: '8px' } },
                renderAvatar(reel.username, reelAvatar, '#0095f6', '36px'),
                React.createElement('span', { style: { fontWeight: '700', fontSize: '15px', display: 'flex', alignItems: 'center' } }, 
                  reel.username,
                  renderVerifiedBadge(reel.username, '15px')
                )
              ),
              reel.content && React.createElement('div', { style: { fontSize: '14px', marginBottom: '6px' } }, reel.content),
              reel.music_track && React.createElement('div', { style: { fontSize: '12px', color: '#a0d1ff', marginBottom: '10px', fontWeight: '600' } }, '🎵 ', reel.music_track),
              React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '10px' } },
                React.createElement('div', { style: { display: 'flex', gap: '16px' } },
                  React.createElement('button', { onClick: () => toggleLike(reel.id, reel.likes), style: { background: 'none', border: 'none', color: isLiked ? '#ed4956' : '#fff', fontWeight: '700', cursor: 'pointer' } }, `❤️ ${Array.isArray(reel.likes) ? reel.likes.length : 0}`),
                  React.createElement('button', { onClick: () => setActiveCommentPost(reel), style: { background: 'none', border: 'none', color: '#fff', fontWeight: '700', cursor: 'pointer' } }, `💬 ${reel.comments ? reel.comments.length : 0}`)
                ),
                React.createElement('button', { onClick: () => toggleSavePost(reel.id), style: { background: 'none', border: 'none', color: isSaved ? '#0095f6' : '#fff', fontWeight: '700', cursor: 'pointer' } }, isSaved ? 'Saved' : 'Save')
              )
            )
          );
        })
      ),

      // Search Tab View
      viewMode === 'search' && !focusedSinglePost && React.createElement('div', { style: { padding: '15px' } },
        React.createElement('div', { style: { position: 'relative', display: 'flex', alignItems: 'center', marginBottom: '15px' } },
          React.createElement('input', { type: 'text', placeholder: 'Search users or bios...', value: searchQuery, onChange: e => setSearchQuery(e.target.value), style: { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', backgroundColor: '#ffffff', color: '#262626', fontSize: '14px', outline: 'none' } })
        ),
        React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          filteredSearchUsers.length === 0 ? React.createElement('div', { style: { color: '#737373', fontSize: '13px', textAlign: 'center', marginTop: '20px' } }, 'No users found') :
          filteredSearchUsers.map(u => React.createElement('div', { key: u.username, onClick: () => openProfileView(u.username), style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', padding: '12px', borderRadius: '12px', border: '1px solid #e6e6e6', cursor: 'pointer' } },
            React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
              renderAvatar(u.username, u.avatar_url, u.avatar_color || '#0095f6', '44px'),
              React.createElement('div', null,
                React.createElement('div', { style: { fontSize: '14px', fontWeight: '700', color: '#000000', display: 'flex', alignItems: 'center' } }, 
                  u.username,
                  renderVerifiedBadge(u.username, '14px')
                ),
                u.bio && React.createElement('div', { style: { fontSize: '12px', color: '#737373' } }, u.bio)
              )
            ),
            u.username !== username && React.createElement('button', { onClick: (e) => { e.stopPropagation(); toggleFollowUser(u.username); }, style: { backgroundColor: followingList.includes(u.username) ? '#efefef' : '#0095f6', color: followingList.includes(u.username) ? '#262626' : '#ffffff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontSize: '13px', cursor: 'pointer', fontWeight: '700' } }, followingList.includes(u.username) ? 'Following' : 'Follow')
          ))
        )
      ),

      // Profile Tab View
      viewMode === 'profile' && !focusedSinglePost && React.createElement('div', { style: { backgroundColor: '#ffffff', minHeight: '100vh', paddingBottom: '20px' } },
        React.createElement('div', { style: { padding: '16px', display: 'flex', alignItems: 'center', gap: '20px' } },
          renderAvatar(currentProfileName, activeProfileAvatar || userAvatar, activeProfileColor, '80px'),
          React.createElement('div', { style: { display: 'flex', justifyContent: 'space-around', flex: 1 } },
            React.createElement('div', { style: { textAlign: 'center' } },
              React.createElement('div', { style: { fontWeight: '700', fontSize: '16px' } }, myPosts.length),
              React.createElement('div', { style: { fontSize: '12px', color: '#737373' } }, 'posts')
            ),
            React.createElement('div', { style: { textAlign: 'center' } },
              React.createElement('div', { style: { fontWeight: '700', fontSize: '16px' } }, '1'),
              React.createElement('div', { style: { fontSize: '12px', color: '#737373' } }, 'followers')
            ),
            React.createElement('div', { style: { textAlign: 'center' } },
              React.createElement('div', { style: { fontWeight: '700', fontSize: '16px' } }, followingList.length),
              React.createElement('div', { style: { fontSize: '12px', color: '#737373' } }, 'following')
            )
          )
        ),
        React.createElement('div', { style: { padding: '0 16px 16px 16px' } },
          React.createElement('div', { style: { fontWeight: '700', fontSize: '14px', marginBottom: '4px', display: 'flex', alignItems: 'center' } }, 
            currentProfileName,
            renderVerifiedBadge(currentProfileName, '15px')
          ),
          React.createElement('div', { style: { fontSize: '13px', color: '#262626', whiteSpace: 'pre-line', marginBottom: '6px' } }, activeProfileBio || userBio),
          (activeProfileDob || signupDob) && React.createElement('div', { style: { fontSize: '12px', color: '#737373' } }, `🎂 ${activeProfileDob || signupDob}`)
        ),
        React.createElement('div', { style: { display: 'flex', borderTop: '1px solid #dbdbdb', borderBottom: '1px solid #dbdbdb' } },
          React.createElement('button', { onClick: () => setProfileTab('posts'), style: { flex: 1, padding: '12px', background: 'none', border: 'none', borderBottom: profileTab === 'posts' ? '2px solid #000' : 'none', fontWeight: profileTab === 'posts' ? '700' : '400', cursor: 'pointer' } }, 'Posts'),
          React.createElement('button', { onClick: () => setProfileTab('saved'), style: { flex: 1, padding: '12px', background: 'none', border: 'none', borderBottom: profileTab === 'saved' ? '2px solid #000' : 'none', fontWeight: profileTab === 'saved' ? '700' : '400', cursor: 'pointer' } }, 'Saved')
        ),
        React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2px', backgroundColor: '#efefef' } },
          displayedGridPosts.length === 0 ? React.createElement('div', { style: { gridColumn: 'span 3', textAlign: 'center', padding: '40px', backgroundColor: '#fff', color: '#737373' } }, 'No posts yet') :
          displayedGridPosts.map(p => {
            const hasMedia = p.image_urls && p.image_urls.length > 0 && p.image_urls[0];
            const isVideo = hasMedia && (p.image_urls[0].endsWith('.mp4') || p.image_urls[0].endsWith('.mov') || p.image_urls[0].includes('video'));

            return React.createElement('div', { 
              key: p.id, 
              onClick: () => setFocusedSinglePost(p), 
              style: { 
                aspectRatio: '1 / 1', 
                width: '100%',
                backgroundColor: '#fafafa', 
                cursor: 'pointer', 
                position: 'relative', 
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              } 
            },
              isVideo ?
                React.createElement('video', { src: p.image_urls[0], style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } }) :
              hasMedia ?
                React.createElement('img', { src: p.image_urls[0], style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } }) :
                React.createElement('div', { style: { padding: '8px', fontSize: '11px', textAlign: 'center', color: '#262626', wordBreak: 'break-word', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' } }, p.content || '')
            );
          })
        )
      ),

      viewMode === 'notifications' && !focusedSinglePost && React.createElement('div', { style: { backgroundColor: '#ffffff', minHeight: '100vh', padding: '16px' } },
        React.createElement('h2', { style: { fontSize: '18px', fontWeight: '600', marginBottom: '15px', borderBottom: '1px solid #dbdbdb', paddingBottom: '10px' } }, 'Notifications'),
        notificationsList.length === 0 ? React.createElement('div', { style: { color: '#737373', fontSize: '13px', textAlign: 'center' } }, 'No notifications yet') :
        notificationsList.map(n => React.createElement('div', { key: n.id, style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', fontSize: '14px' } },
          React.createElement('span', { style: { fontWeight: '600', display: 'inline-flex', alignItems: 'center' } }, 
            n.username,
            renderVerifiedBadge(n.username, '13px')
          ),
          React.createElement('span', null, n.text)
        ))
      ),

      // Credits View
      viewMode === 'credits' && React.createElement('div', { style: { padding: '16px', backgroundColor: '#ffffff', minHeight: '100vh' } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '15px', borderBottom: '1px solid #e5e5e5', paddingBottom: '15px', marginBottom: '20px' } },
          React.createElement('button', { onClick: () => setViewMode('feed'), style: { backgroundColor: '#f0f0f0', border: 'none', borderRadius: '6px', padding: '8px 14px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' } }, '← Back'),
          React.createElement('h2', { style: { fontSize: '18px', fontWeight: '600', margin: 0 } }, INFO_PAGES_DATA.credits.title)
        ),
        React.createElement('div', { style: { fontSize: '15px', lineHeight: '1.6', color: '#333', whiteSpace: 'pre-line' } }, INFO_PAGES_DATA.credits.text)
      ),

      // Terms of Service View
      viewMode === 'tos' && React.createElement('div', { style: { padding: '16px', backgroundColor: '#ffffff', minHeight: '100vh' } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '15px', borderBottom: '1px solid #e5e5e5', paddingBottom: '15px', marginBottom: '20px' } },
          React.createElement('button', { onClick: () => setViewMode('feed'), style: { backgroundColor: '#f0f0f0', border: 'none', borderRadius: '6px', padding: '8px 14px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' } }, '← Back'),
          React.createElement('h2', { style: { fontSize: '18px', fontWeight: '600', margin: 0 } }, INFO_PAGES_DATA.tos.title)
        ),
        React.createElement('div', { style: { fontSize: '15px', lineHeight: '1.6', color: '#333', whiteSpace: 'pre-line' } }, INFO_PAGES_DATA.tos.text)
      )

    ),

    // Create Post / Reel Modal Popup with Instagram-Style Live Music Picker
    showPostModal && React.createElement('div', { style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' } },
      React.createElement('div', { style: { backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '400px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '90vh', overflowY: 'auto' } },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #efefef', paddingBottom: '10px' } },
          React.createElement('h3', { style: { margin: 0, fontSize: '16px' } }, 'Create New Post or Reel'),
          React.createElement('button', { onClick: () => setShowPostModal(false), style: { background: 'none', border: 'none', fontSize: '16px', cursor: 'pointer' } }, '✕')
        ),
        React.createElement('textarea', { placeholder: 'Write a caption...', value: newPostText, onChange: e => setNewPostText(e.target.value), style: { width: '100%', height: '80px', padding: '10px', borderRadius: '8px', border: '1px solid #dbdbdb', fontSize: '14px', outline: 'none', resize: 'none' } }),
        React.createElement('div', null,
          React.createElement('label', { style: { fontSize: '13px', color: '#737373', display: 'block', marginBottom: '4px' } }, 'Select Photo or Video (Videos become Reels):'),
          React.createElement('input', { type: 'file', accept: 'image/*,video/*', multiple: true, onChange: e => setSelectedMediaFiles(Array.from(e.target.files)), style: { fontSize: '12px' } })
        ),
        
        // Add Audio Button (Instagram Style)
        React.createElement('div', { style: { borderTop: '1px solid #efefef', paddingTop: '10px', marginTop: '4px' } },
          selectedTrack ? 
            React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f0f8ff', padding: '8px 12px', borderRadius: '8px', fontSize: '13px' } },
              React.createElement('span', { style: { fontWeight: '600', color: '#0095f6' } }, `🎵 ${selectedTrack.title} - ${selectedTrack.artist}`),
              React.createElement('button', { onClick: () => setSelectedTrack(null), style: { background: 'none', border: 'none', color: '#ed4956', fontWeight: 'bold', cursor: 'pointer' } }, 'Remove')
            ) :
            React.createElement('button', { type: 'button', onClick: () => setShowMusicPicker(true), style: { width: '100%', padding: '10px', backgroundColor: '#fafafa', border: '1px solid #dbdbdb', borderRadius: '8px', fontWeight: '600', color: '#262626', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' } },
              '🎵 Add Music to Reel'
            )
        ),

        React.createElement('button', { onClick: handlePostSubmit, disabled: uploading, style: { backgroundColor: '#0095f6', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', marginTop: '10px' } }, uploading ? 'Posting...' : 'Share')
      )
    ),

    // Live Music Search & Selection Modal
    showMusicPicker && React.createElement('div', { style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' } },
      React.createElement('div', { style: { backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '420px', maxHeight: '80vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' } },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', borderBottom: '1px solid #efefef' } },
          React.createElement('h3', { style: { margin: 0, fontSize: '16px' } }, 'Choose Audio Track'),
          React.createElement('button', { onClick: () => setShowMusicPicker(false), style: { background: 'none', border: 'none', fontSize: '16px', cursor: 'pointer' } }, '✕')
        ),
        React.createElement('div', { style: { padding: '12px', borderBottom: '1px solid #efefef', display: 'flex', gap: '8px' } },
          React.createElement('input', { 
            type: 'text', 
            placeholder: 'Search any song or artist...', 
            value: musicSearchQuery, 
            onChange: e => setMusicSearchQuery(e.target.value),
            onKeyDown: e => { if (e.key === 'Enter') searchYouTubeMusic(musicSearchQuery); },
            style: { flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #dbdbdb', outline: 'none', fontSize: '14px' } 
          }),
          React.createElement('button', { onClick: () => searchYouTubeMusic(musicSearchQuery), style: { backgroundColor: '#0095f6', color: '#fff', border: 'none', padding: '0 16px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' } }, 'Search')
        ),
        React.createElement('div', { style: { flex: 1, overflowY: 'auto', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' } },
          isSearchingMusic ? React.createElement('div', { style: { textAlign: 'center', padding: '30px', color: '#737373' } }, 'Searching music database...') :
          youtubeMusicResults.length === 0 ? React.createElement('div', { style: { textAlign: 'center', padding: '30px', color: '#737373', fontSize: '13px' } }, 'Type an artist or song name above to search live tracks.') :
          youtubeMusicResults.map(track => React.createElement('div', { 
            key: track.id, 
            onClick: () => { setSelectedTrack(track); setShowMusicPicker(false); }, 
            style: { display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', borderRadius: '8px', cursor: 'pointer', backgroundColor: '#fafafa', border: '1px solid #efefef' } 
          },
            track.artwork && React.createElement('img', { src: track.artwork, style: { width: '44px', height: '44px', borderRadius: '6px', objectFit: 'cover' } }),
            React.createElement('div', { style: { flex: 1 } },
              React.createElement('div', { style: { fontSize: '14px', fontWeight: '600', color: '#000' } }, track.title),
              React.createElement('div', { style: { fontSize: '12px', color: '#737373' } }, track.artist)
            ),
            React.createElement('span', { style: { color: '#0095f6', fontWeight: '600', fontSize: '13px' } }, 'Select')
          ))
        )
      )
    ),

    // Comments Modal
    activeCommentPost && React.createElement('div', { style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' } },
      React.createElement('div', { style: { backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '400px', maxHeight: '80vh', display: 'flex', flexDirection: 'column' } },
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', borderBottom: '1px solid #efefef' } },
          React.createElement('h3', { style: { margin: 0, fontSize: '16px' } }, 'Comments'),
          React.createElement('button', { onClick: () => setActiveCommentPost(null), style: { background: 'none', border: 'none', fontSize: '16px', cursor: 'pointer' } }, '✕')
        ),
        React.createElement('div', { style: { flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' } },
          (!activeCommentPost.comments || activeCommentPost.comments.length === 0) ? React.createElement('div', { style: { color: '#737373', textAlign: 'center', padding: '20px' } }, 'No comments yet. Be the first!') :
          activeCommentPost.comments.map(c => React.createElement('div', { key: c.id, style: { fontSize: '13px' } },
            React.createElement('span', { onClick: () => { setActiveCommentPost(null); openProfileView(c.username); }, style: { fontWeight: '700', marginRight: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' } }, 
              c.username,
              renderVerifiedBadge(c.username, '13px')
            ),
            React.createElement('span', null, c.content)
          ))
        ),
        React.createElement('form', { onSubmit: (e) => handleCommentSubmit(e, activeCommentPost.id, activeCommentPost.comments), style: { display: 'flex', borderTop: '1px solid #efefef', padding: '10px' } },
          React.createElement('input', { type: 'text', placeholder: 'Add a comment...', value: commentInputs[activeCommentPost.id] || '', onChange: e => setCommentInputs(prev => ({ ...prev, [activeCommentPost.id]: e.target.value })), style: { flex: 1, border: 'none', outline: 'none', fontSize: '14px', padding: '6px' } }),
          React.createElement('button', { type: 'submit', style: { background: 'none', border: 'none', color: '#0095f6', fontWeight: '700', cursor: 'pointer' } }, 'Post')
        )
      )
    ),

    // Slide-out Side Menu Drawer
    showSideMenu && React.createElement('div', { style: { position: 'fixed', top: 0, right: 0, bottom: 0, width: '280px', backgroundColor: '#ffffff', boxShadow: '-2px 0 10px rgba(0,0,0,0.1)', zIndex: 130, padding: '20px', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' } },
      React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #dbdbdb', paddingBottom: '15px', marginBottom: '20px' } },
        React.createElement('h3', { style: { margin: 0, fontSize: '16px', fontWeight: '700' } }, 'Settings & Menu'),
        React.createElement('button', { onClick: () => setShowSideMenu(false), style: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: '700' } }, '✕')
      ),
      React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
        React.createElement('button', { onClick: () => { setShowSideMenu(false); setViewMode('credits'); }, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '12px 14px', backgroundColor: '#f9f9f9', border: '1px solid #e0e0e0', borderRadius: '8px', cursor: 'pointer', fontWeight: '500', fontSize: '14px' } },
          React.createElement('span', null, '📜 Credits'),
          React.createElement('span', null, '→')
        ),
        React.createElement('button', { onClick: () => { setShowSideMenu(false); setViewMode('tos'); }, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '12px 14px', backgroundColor: '#f9f9f9', border: '1px solid #e0e0e0', borderRadius: '8px', cursor: 'pointer', fontWeight: '500', fontSize: '14px' } },
          React.createElement('span', null, '⚖️ Terms of Service'),
          React.createElement('span', null, '→')
        )
      )
    ),

    // Bottom Navigation Bar with Feed, Reels, Search, and Profile
    React.createElement('nav', { style: { position: 'fixed', bottom: 0, left: 0, right: 0, backgroundColor: '#ffffff', borderTop: '1px solid #dbdbdb', display: 'flex', justifyContent: 'space-around', padding: '10px 0', zIndex: 50, maxWidth: '470px', margin: '0 auto' } },
      React.createElement('button', { onClick: () => { setViewMode('feed'); setFocusedSinglePost(null); }, style: { background: 'none', border: 'none', cursor: 'pointer', fontWeight: viewMode === 'feed' ? 'bold' : 'normal', color: viewMode === 'feed' ? '#0095f6' : '#262626' } }, 'Feed'),
      React.createElement('button', { onClick: () => { setViewMode('reels'); setFocusedSinglePost(null); }, style: { background: 'none', border: 'none', cursor: 'pointer', fontWeight: viewMode === 'reels' ? 'bold' : 'normal', color: viewMode === 'reels' ? '#0095f6' : '#262626' } }, 'Reels'),
      React.createElement('button', { onClick: () => { setViewMode('search'); setFocusedSinglePost(null); }, style: { background: 'none', border: 'none', cursor: 'pointer', fontWeight: viewMode === 'search' ? 'bold' : 'normal', color: viewMode === 'search' ? '#0095f6' : '#262626' } }, 'Search'),
      React.createElement('button', { onClick: () => { openProfileView(username); setFocusedSinglePost(null); }, style: { background: 'none', border: 'none', cursor: 'pointer', fontWeight: viewMode === 'profile' ? 'bold' : 'normal', color: viewMode === 'profile' ? '#0095f6' : '#262626' } }, 'Profile')
    )
  );
};