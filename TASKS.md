The tasks are in implementation order. Each task comes after the tasks that it needs. Work from top to bottom. Delete a line when its pull request is merged. The done rule is at the end.

* "Look" names the pictures in docs/design.

1. CHECKS
- Reject comments: TypeScript, Python, CSS, SQL and config files. This also rejects "type: ignore"
- Reject comments with a hook, directly after an agent writes a file
- Enforce blank lines between the steps of a Python function
- Secret test: fail when a key or a password is in the repository
- Package test: fail when a package has a known security problem
- Ask the repository admin to protect main and to turn on secret scanning with push protection

* All checks run in scripts/check.sh. There is no CI on GitHub.

2. API BASE
- Use one error format with a message that the user can understand
- Make the TypeScript types from the API schema. scripts/check.sh fails when they are old
- Access test: fail when a route has no access rule
- Limits for all public routes
- Security headers and a strict content policy
- Logs without personal data
- Save API keys encrypted in the database. An admin can write a key but never read it
- Start the workers with the same command as the app, with the four task queues and the daily clean-up
- Save audio and pictures in the private storage, and read them only through the API

3. PAGE FRAME
- Pages for 403, 500, offline and maintenance
- Screenshot test: fail when a page or a state has no screenshot
- Screenshots of each page: full, empty, loading, error and worst case
- Screenshots at eight sizes in Chromium and at two sizes in Firefox and WebKit
- Leak test: search all pages, API answers, headers and page source for technical words. The text files have this test already

* Look: all pictures in docs/design show the frame. dark.webp has the dark colours.

4. ACCOUNTS
- HTTPS address for the app, because email links, the Google sign-in and the camera need it
- User, moderator and admin roles
- Make the first admin with a command
- Separate area for admins. A moderator sees only reports and content
- Ask for the password again at the entrance
- Audit log of each admin action
- First admin page: enter and test the mail account and the Google sign-in
- Terms, with the use policy of the music model
- Privacy with the KVKK text, cookies and copyright pages
- Emails in Turkish and English: verify, reset, welcome, new device, account deleted
- Sign up with email, password and consent to the terms
- Ask for an age of 18 or more at each sign-up, also with Google
- Closed demo: an admin invites people by email, and only they can sign up
- Email verification with a link. Send it again after a wait time
- Log in with email
- Keep the user signed in for 30 days
- Limit the attempts for login, sign-up and email links
- Password reset with a link
- Log in with Google
- Connect Google to an account that has the same verified email
- Settings: account, password, language, playback, privacy, notifications, devices
- Show the active devices. Sign out one device or all devices
- Show a blocked user the reason and a contact
- Free, Individual and Business as a label only
- Free is the default. An admin can change the label
- Show the label in Settings
- No prices, no payment and no difference in functions

* Look: onboarding, settings

5. ONBOARDING
- List of artists and styles for the onboarding
- First artists: Tarkan, Sezen Aksu, Ajda Pekkan, Sertab Erener, Kenan Doğulu, Mabel Matiz, Hadise, Murat Boz, Edis, Simge, Zeynep Bastık, Melike Şahin
- Change each artist to style words: genre, tempo, instruments, period, type of voice. Example for Tarkan: Turkish dance pop, 100–115 BPM, darbuka, synth strings, male voice
- Onboarding 1: username, with a direct check if it is free
- Onboarding 2: venue type: café, restaurant, bar, shop, gym, hotel, office, home
- Onboarding 3: favourite music styles and Turkish pop artists, as large buttons
- Skip the onboarding and do it later in Settings
- Safe upload of photos and profile pictures
- Edit profile: picture, name, username, bio

* Artist names are only text. No photos, no album covers, no copy of a voice. A name never goes to a model.
* Look: onboarding, venue, profile-edit

6. AI SETTINGS AND LOCAL MODELS
- Local AI or API AI selection for photos, text, music and covers. For music: the local model, Google Lyria or ElevenLabs
- The admin enters address, key, model and extra fields, one time for photos and one time for text
- AI models and API keys, with a time limit and a second choice when the first one fails
- Daily song limit for each user and monthly budget, with a warning at 80 % and a stop at 100 %
- One client in OpenAI format for the local model, DeepSeek and other services
- For each AI client, a stand-in that answers only in the tests, so that a test needs no key and no money
- Test button with result, time and cost
- Run Qwen4-35B-A3B on the RTX 2000 Ada (16 GB), with a part of the model in main memory
- Run the picture model FLUX.2 klein 4B on the RTX 4000 Ada (20 GB)
- Start both with a "models" profile in compose.yaml
- Pin the version of each model and check the files after the download
- Keep the model files out of the repository
- Let only the workers reach the models
- Wait when another program uses the GPU memory
- Start a model again when it stops
- Local AI status: GPU load, memory, temperature, loaded model, songs in line
- Measure the memory and the time of each model on the workstation
- Test 20 photos: café, restaurant, shop, office and home, by day and by night
- Test 20 Turkish lyrics. A Turkish speaker reads each one
- Test five covers for each genre
- Write the time, the memory and the test results in the pull request

* The demo does not need a local music model. ElevenLabs makes the songs.

7. VENUE PHOTO AND MOOD
- Ask for the camera with a clear reason
- Change between the front and the rear camera
- Turn on the "Analyze mood" button and send the photo to the API
- Make the photo smaller in the browser before the upload
- AI finds the mood: valence, texture, energy, summary, tags
- Never describe or recognize people
- Hostile text in photos, lyrics and mood texts does not change the behaviour of the AI
- Give the answer in less than 10 seconds, with a calm waiting state
- Delete the photo directly after the analysis, and tell the user
- No photo of a room stays after the analysis, also after an error
- Show the result in the three mood bars: a label, and a word from red to green. No number, no arrow, no second line
- Show the summary and the tags in the language of the user
- Manual mode: the user moves the bars. Automatic mode stops until the user starts it again
- Mood history of the venue
- Use a saved mood again

* Look: mood, mood-result

8. MUSIC GENERATION
- One interface for all music services, so that another service can replace ElevenLabs without a change in the pages
- Connect ElevenLabs. The operator enters the key, the model and the budget in the admin page
- Stop at the monthly budget from the first paid song
- Test 10 Turkish songs, Extend, Variation and the lyric times with the real key: about 20 minutes, $3. Ask the operator first
- Check the text and the lyrics before the work starts. Refuse artist names and harmful text with a friendly message
- Simple view: use the mood of the photo in the three bars, and turn on the "Plan 5 songs" button
- Length from 30 seconds to 5 minutes, 2 minutes as the default
- Show only the actions and the lengths that the selected music service has
- Show the place in line, the progress and the usual time
- Continue the work when the user closes the page
- Cancel a song that waits or a song that is in work
- Give all songs the same loudness and remove the silence at the start and the end
- Keep a lossless master and make a smaller file for the player
- Automatic title that is different from the last 20 titles
- Automatic track cover in one house style
- AI lyrics writer: idea, style and language, then edit or write again
- Vocals: instrumental, female or male, in Turkish, English and the other languages of the model
- Advanced view: mood sliders, lyrics, genre, tempo, length, vocals, language

* Look: generate, generate-plan, generate-progress

9. MUSIC PLAYER (SPOTIFY LAYOUT)
- Song table and bottom bar as in Spotify, with the look of the design
- Play, pause, next, previous, seek, volume, mute
- Previous starts the song again after 3 seconds
- Show "Press Play" when the browser blocks the sound
- Continue the music when the page changes
- Queue: view, change the order, remove, play next, add to queue, clear
- Shuffle that plays each song one time, repeat all, repeat one
- Load the next song early, so that there is no gap
- Go to the next song when a song does not load. Stop after three errors
- Continue with the loaded songs when the connection stops
- Crossfade from 0 to 12 seconds
- Keep the queue and the position after a reload
- Play in one browser tab only
- Now Playing panel with cover, title, maker and next song
- Full screen with the colours of the cover
- Synchronized lyrics: the current line is bright, and a click goes to the line
- Mobile player: mini player, swipe up for full screen, swipe to the side for the next song
- Sleep timer: 15, 30, 45 or 60 minutes or the end of the song, with a slow fade
- Lock screen and headset controls
- Keyboard controls with a help window
- Count a play after 30 seconds
- Listening history for each day, with clear
- Test: the music continues for 30 minutes in a hidden tab and for 10 minutes without a connection
- Test the lock screen on a real iPhone. If the fade stops the music there, play without a fade on that phone

* Look: player, player-queue, player-full, history

10. SONG PAGE AND SONG ACTIONS
- Show the three saved songs that are closest to the mood
- Track page: cover, lyrics, maker, mood, similar songs
- Generation history with filters, play, try again and delete
- Edit the title
- Regenerate: the same wishes, a new song
- Extend: the same start, a longer song
- Make variation: the same music, a different sound
- Download as MP3 and WAV, with title, cover and an "AI-generated" mark in the file
- Notifications page and bell: song ready, new follower, fork of a playlist, report result, announcement
- Tell the user when a song is ready

* Look: song, notifications

11. AUTOMATIC MODE
- Automatic mode: a new photo each 20 seconds, 1 minute or 5 minutes
- Show the camera state all the time, with a stop button
- Change the music only after three equal results in sequence
- Follow the room: play the closest saved songs first, then make new songs
- Continue automatic mode when the tab is hidden

12. PLAYLISTS
- Create, edit, delete, with undo
- Playlist page
- Add songs from each song menu. Warn when the song is already in the playlist
- Remove songs, with undo
- Change the order with the mouse, a finger or the keyboard
- Select many songs: add, move, remove
- Show the number of songs and the total time
- Sort and search in a playlist
- Like button and song menu: play next, add to playlist, share
- Liked songs as an automatic playlist
- Folders
- Library: songs, playlists, folders and likes, with sort and filter
- Public, unlisted or private, with private as the default
- Before a playlist becomes public, ask to publish its private songs too
- Share link with a preview picture. Nobody can guess an unlisted link
- Listen to public playlists
- Fork a public playlist to the own library, with the name of the first maker
- When a song is deleted or private, other playlists skip it and show it in grey
- AI playlist from a mood text: 5 to 25 songs
- The AI first selects songs that fit, then makes new songs for the gaps. Show the plan before the work starts
- An AI playlist is private until the user shares it

* Look: library, playlist

13. PLAYLIST COVERS
- Show a cover from the first four song covers until the new cover is ready
- Start the cover automatically at the fourth song
- Make the picture idea from the playlist name, genres and moods
- Use one house style with no text, no people and no logos
- Check the picture before a user sees it. Make it again when it is not good
- Save three sizes in WebP
- Change the cover on open pages with a soft fade
- Keep the old cover when the new one fails
- Make a new cover when more than half of the songs change, one time each day maximum

14. BASE PLAYLISTS FOR EACH VENUE
- For the demo, make 3 songs of 1 minute for each playlist: 48 minutes, about $7. Ask the operator first
- Café, Morning Light: acoustic folk, 78–90 BPM, fingerpicked guitar, no voice (0.4 / −0.9 / −0.5)
- Café, Afternoon Cups: bossa nova, 108–118 BPM, flute, Turkish female voice (0.6 / −0.7 / −0.1)
- Restaurant, Long Dinner: jazz trio, 64–76 BPM, grand piano, no voice (0.1 / −0.8 / −0.6)
- Restaurant, Meyhane Evening: acoustic fasıl, 92–104 BPM, clarinet, Turkish male voice (0.3 / −1.0 / 0.2)
- Bar, Late Neon: nu-disco, 114–122 BPM, funk guitar, English female voice (0.8 / 0.5 / 0.6)
- Bar, Deep Hours: trip-hop, 84–94 BPM, electric piano, no voice (−0.3 / 0.4 / −0.2)
- Shop, Fresh Arrivals: indie pop, 104–112 BPM, bright electric guitar, Turkish female voice (0.7 / −0.2 / 0.4)
- Shop, Window Walk: deep house, 120–124 BPM, soft organ, no voice (0.4 / 0.8 / 0.3)
- Gym, Heavy Set: drum and bass, 172–176 BPM, distorted bass, no voice (0.0 / 1.0 / 1.0)
- Gym, Final Sprint: big room electro, 128–132 BPM, saw synth, no voice (0.8 / 1.0 / 0.9)
- Hotel, Quiet Lobby: neoclassical, 56–66 BPM, felt piano, no voice (−0.1 / −0.9 / −0.9)
- Hotel, Bosphorus Lounge: Anatolian chill-out, 96–102 BPM, ney, no voice (0.2 / 0.3 / −0.3)
- Office, Deep Focus: ambient, 60–70 BPM, warm synth pads, no voice (0.0 / 0.7 / −1.0)
- Office, Steady Desk: lo-fi hip-hop, 80–88 BPM, vibraphone, no voice (0.2 / 0.1 / −0.4)
- Home, Sunday Slow: Turkish pop ballad, 68–80 BPM, string section, Turkish female voice (−0.4 / −0.5 / −0.5)
- Home, Friends Over: Turkish dance pop, 98–108 BPM, darbuka and synth brass, Turkish male and female voice (0.9 / 0.4 / 0.7)
- Listen to each song. Replace songs that sound alike
- Blind test: a listener hears one song and names the playlist. At least 8 of 10 answers are correct
- Make a house cover for each playlist
- An admin can replace the songs and the playlists

* The numbers are valence, texture and energy, from −1 to 1. The playlist names are working titles.
* The music of each venue must be clearly different. No two playlists have the same genre, tempo range and lead instrument.

15. PEOPLE, SEARCH AND HOME
- Public profile: picture, bio, public songs and playlists, followers
- Follow people. Lists of followers and following
- Turn on the search field
- Search: songs, playlists and people, with filters and recent searches
- Find "ışık" also when the user writes "isik"
- Explore: genres, moods, venue types, charts
- Private and unlisted songs, playlists and pictures never appear in search, profiles or sitemaps
- Home: playlists for the venue, recent plays, new songs, popular songs
- Show the playlists of the venue type first on Home and at the end of the onboarding
- Use the answers for Home, for the first playlist and for new songs

* Look: profile, search, explore, home

16. REPORTS AND HELP
- Report a song, a picture, a playlist or a person, also from the song menu
- Block a person
- Report moderation: decision, reason, message to both users
- Help page with questions and answers, and a contact form
- Copyright complaint form

* Look: report, help

17. ADMIN PANEL
- User management: search, view, change role, change label, block, delete
- Content management: songs, pictures and playlists: search, hide, restore, delete
- Dashboard: users, songs, plays, cost and errors for a day, a week and a month
- Job monitor: try again, cancel, songs that need a review
- Local and API comparison: time, failures, cost and likes
- Logs with filters, and a page for the audit log
- Site settings: sign-up open or only with an invitation, maintenance mode, announcement in both languages
- Featured content on Home
- Use the admin panel on a phone

18. OWN DATA
- Data export: one ZIP file with songs, playlists and account data
- Account deletion with a clear list of what is deleted

19. LANDING PAGE
- Hero with one message and one sign-up button
- How it works in three steps: photo, mood, music
- Playable demo tracks without login, one for each venue type
- Features, example covers, FAQ
- Say that this is a free student research project
- Titles, descriptions, share pictures, sitemap and structured data in both languages
- Send signed-in users to Home

20. FESTIVE THEMES
- Start and stop by date, in Istanbul time
- Festive themes: dates, on, off, preview
- Change only colours, small pictures, the landing hero and one featured playlist. The layout stays the same
- New Year from 15 December to 5 January: soft snow, warm lights, festive logo, festive playlist
- Snow never covers a button or a text
- Show no snow with reduced motion or in a hidden tab
- The user can turn the theme off
- A "New Year" choice in the generator
- Next themes: 14 February, 23 April, 19 May, 30 August, 29 October, Ramazan Bayramı, Kurban Bayramı
- Screenshots of the main pages in each festive theme and with reduced motion

21. OTHER MUSIC SERVICES
- Connect the next service that the operator provides: Google Lyria or the local model ACE Music v1 Flash
- Google Lyria: songs from about 45 seconds, Extend and Variation for 55 days, download of the original file
- ACE Music: run it on the RTX 4000 Ada (20 GB) with its own worker, and pin its version
- ACE Music: show its link in the README and on each screen that needs it
- ACE Music: test if a finished song can become longer. If not, make the longer song again from the same lyrics and style
- Test 20 Turkish songs and their lyric times. A Turkish speaker listens to each one
- Make 10 full songs for each base playlist with the new service
- Replace the ElevenLabs songs in the public playlists

22. FINAL CHECK OF ALL PAGES
- All pages from 320 to 2560 pixels, portrait and landscape
- No scroll to the side, no cut text, no covered button
- Fill each page with extreme data and repair what breaks
- Find and repair each jump of the page during loading
- Interrupt each animation and check that it does not jump
- Text at 200 % size stays readable
- Accessibility check to WCAG 2.2 AA
- Chrome, Edge, Firefox and Safari on computers, Safari on iPhone, Chrome on Android
- A person tests the main path on a real iPhone and a real Android phone
- User A cannot read or change the data of user B, on each route
- Each role can do only its own work
- Security review of the full app before the release
- Delete docs/design, because all pages are done

23. RELEASE
- Run the app and the models on the workstation, and start them again after a restart
- Daily backup of the database and the storage, and one real restore
- Keep a copy of the encryption key in a different place than the backup
- Alert when the app, a worker or a model stops
- Load test: 50 listeners and 20 songs in line
- Test the full path in a real browser: sign up, onboarding, photo, mood, song, player, playlist, cover, share, delete account
- Short guide for users and for the admin
- One week of use by the team, then repair all problems that block a user
- A person with legal knowledge reads the legal pages
- Trial and survey in a real venue. The venue tells its customers about the camera and has a music permit
- Open the sign-up to everyone
- Update the packages and the skills each month

* The sign-up stays closed until step 21 is done, or until ElevenLabs gives a written permission.

DONE RULE FOR EACH TASK
- It works in a real browser on a phone size and on a desktop size
- It has a loading, an empty and an error state
- The server checks the input and the access
- It has a test, and each page has screenshots that a person or an agent looked at
- All text is in Turkish and English, with no technical words
- The code has no comments and no unused parts
- The code follows "One correct way" in AGENTS.md: no copy, no hidden failure, no patch
- The animation follows the skills and stops with reduced motion
- A second person reviewed the change
