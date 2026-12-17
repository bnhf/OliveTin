// ==UserScript==
// @name         OliveTin Dropdown for CDVR WebUI
// @namespace    local
// @version      2026.12.11.0241
// @description  Adds OliveTin dropdown to Channels UI; runs OliveTin actions with dynamic forms
// @author       bnhf
// @match        http*://*/admin/*
// @match        http*://*/admin
// @run-at       document-idle
//
// @require      https://cdn.jsdelivr.net/npm/@xterm/xterm@5.5.0/lib/xterm.min.js
// @require      https://cdn.jsdelivr.net/npm/@xterm/addon-fit@0.10.0/lib/addon-fit.min.js
// @resource     XTERM_CSS https://cdn.jsdelivr.net/npm/@xterm/xterm@5.5.0/css/xterm.min.css
//
// @grant        GM_xmlhttpRequest
// @grant        GM_getResourceText
// @grant        GM_addStyle
// @connect      ${PORTAINER_HOST}
// ==/UserScript==
/* eslint-disable no-multi-spaces */

(() => {
  "use strict";

  // ============================================================
  // CONFIG - Edit this section to add new OliveTin actions
  // ============================================================

  const OLIVETIN_BASE = "http://${PORTAINER_HOST}:1337";
  const DVR_VALUE = "${CHANNELS_DVR} ${CHANNELS_DVR_ALTERNATES}";

  // Parse DVR_VALUE into an array of servers (space-separated, filter empty strings)
  const DVR_SERVERS = DVR_VALUE.trim().split(/\s+/).filter(s => s.length > 0);
  const DVR_DEFAULT = DVR_SERVERS[0] || "";

  // Build DVR argument config - dropdown if multiple servers, simple input if single
  function getDvrArgument() {
    if (DVR_SERVERS.length > 1) {
      return {
        name: "dvr",
        label: "DVR Server",
        description: "Select Channels DVR server",
        default: DVR_DEFAULT,
        options: DVR_SERVERS.map(server => ({ display: server, value: server }))
      };
    }
    // Single server - still show it but as a pre-filled input
    return {
      name: "dvr",
      label: "DVR Server",
      description: "Channels DVR server address",
      default: DVR_DEFAULT
    };
  }

  // Define your OliveTin actions here
  // Each action creates a menu item and generates a modal with input fields
  // Actions are sorted alphabetically by label
  const ACTIONS = [
    {
      id: "adbpackages",
      label: "ADB Installed Packages List",
      title: "List Apps Installed on Connected ah4c ADB Devices",
      arguments: [
        { name: "container_name", label: "Container Name", default: "ah4c", description: "ah4c container name" },
      ],
    },
    {
      id: "adbtuneralerts",
      label: "ADBTuner Device Alerter",
      title: "ADBTuner Device Alerter",
      arguments: [
        getDvrArgument(),
        { name: "frequency", label: "Frequency", default: "30m", description: "Check interval (m for minutes, h for hours). 0 to kill background process" },
        { name: "adbtuner_host_port", label: "ADBTuner Host:Port", default: "${PORTAINER_HOST}:5592", description: "ADBTuner host:port or ip:port" },
        { name: "apprise_url", label: "Apprise URL", default: "none", description: "Apprise URL for notifications (none = use OliveTin ALERT_EMAIL)" },
      ],
    },
    {
      id: "adbalerts",
      label: "ah4c ADB Device Alerts",
      title: "E-Mail ah4c ADB Device Alerts",
      arguments: [
        getDvrArgument(),
        { name: "frequency", label: "Frequency", default: "30m", description: "Check interval (m for minutes, h for hours). 0 to kill background process" },
        { name: "container_name", label: "Container Name", default: "ah4c", description: "ah4c container name" },
      ],
    },
    {
      id: "channels_dvr_monitor_channels",
      label: "Channel Lineup Monitor",
      title: "Channel Lineup Change Notifications",
      arguments: [
        getDvrArgument(),
        { name: "frequency", label: "Frequency (min)", default: "30", description: "Query frequency in minutes (minimum 5). 0 to kill background process" },
        { name: "start", label: "Start Time", default: "none", description: "Future start time in HH:MM format (none = start now)" },
        { name: "email", label: "Sender Email", default: "none", description: "Email address for sender ($ALERT_EMAIL_FROM for env value)" },
        { name: "password", label: "Email Password", default: "none", description: "Email password ($ALERT_EMAIL_PASS for env value)" },
        { name: "recipient", label: "Recipient Email", default: "none", description: "Recipient email ($ALERT_EMAIL_TO for env value)" },
        { name: "text", label: "SMS Number", default: "none", description: "Cell number as 10digits@gateway (none for blank)" },
      ],
    },
    {
      id: "channels_to_csv",
      label: "Channels List CSV",
      title: "Create Channels List in CSV Format",
      arguments: [
        getDvrArgument(),
      ],
    },
    {
      id: "comskipignore",
      label: "Comskip Off/On by Channel",
      title: "Turn Comskip Off/On by Channel",
      arguments: [
        getDvrArgument(),
        { name: "channel", label: "Channel", placeholder: "Enter channel number" },
        {
          name: "action",
          label: "Action",
          description: "Turn Comskip On or Off for the above channel",
          placeholder: "Select action...",
          options: [
            { display: "Off", value: "PUT" },
            { display: "On", value: "DELETE" },
          ]
        },
      ],
    },
    {
      id: "comskipini",
      label: "Comskip Settings",
      title: "Update Comskip Settings Used by Channels DVR",
      arguments: [
        getDvrArgument(),
        { name: "mincombreakstartend", label: "Min Break Start/End", default: "default", description: "min_commercial_break_at_start_or_end (Comskip Default=39)" },
        { name: "alwayskeepfirstsecs", label: "Always Keep First Secs", default: "default", description: "always_keep_first_seconds (Comskip Default=0)" },
        { name: "alwayskeeplastsecs", label: "Always Keep Last Secs", default: "default", description: "always_keep_last_seconds (Comskip Default=0)" },
        { name: "minshowseglength", label: "Min Show Segment Length", default: "default", description: "min_show_segment_length (CDVR Default=222)" },
        { name: "mincommercialbreak", label: "Min Commercial Break", default: "default", description: "min_commercialbreak (CDVR Default=45)" },
        { name: "threadcount", label: "Thread Count", default: "default", description: "threadcount (CDVR Default=1)" },
      ],
    },
    {
      id: "create_collection_from_sources",
      label: "Create Collection from Sources",
      title: "Create a Channel Collection from One or More Sources",
      arguments: [
        getDvrArgument(),
        { name: "collection_name", label: "Collection Name", default: "My Collection", description: "Name for the Channel Collection" },
        { name: "sources", label: "Sources", default: '"Virtual Channels" "DIRECTV"', description: "Sources in quotes, space-separated" },
      ],
    },
    {
      id: "ccextractor",
      label: "Create Subtitles from CC",
      title: "Create Subtitles (.srt) File from Closed Captions",
      arguments: [
        getDvrArgument(),
        { name: "recording_path", label: "Recording Path", default: "Movies", description: "Path relative to mounted dvr path (e.g., TV/The Closer or Movies)" },
        { name: "recording_filename", label: "Recording Filename", placeholder: "Wild (2014) 2023-06-26-1900", description: "Filename without extension" },
      ],
    },
    {
      id: "backupdatabase",
      label: "Custom Backup CDVR Database",
      title: "Backup CDVR Server Database at a Custom Interval",
      arguments: [
        getDvrArgument(),
        { name: "interval", label: "Interval", default: "once", description: "Backup interval (m for minutes, h for hours). once for single run. 0 to kill background process" },
        { name: "healthchecks_io", label: "Healthchecks URL", default: "https://hc-ping.com/your_custom_uuid", description: "Optional healthchecks.io ping URL", optional: true },
      ],
    },
    {
      id: "deletelogs",
      label: "Delete CDVR Recording Log Files",
      title: "Delete Channels DVR Recording Log Files",
      arguments: [
        getDvrArgument(),
        { name: "interval", label: "Interval", default: "once", description: "Run/Age interval (d for days). E.g., 7d = run every 7 days deleting files > 7 days old. 0 to kill" },
        { name: "healthchecks_io", label: "Healthchecks URL", default: "https://hc-ping.com/your_custom_uuid", description: "Optional healthchecks.io ping URL", optional: true },
      ],
    },
    {
      id: "deletewatched",
      label: "Delete Watched Videos",
      title: "Delete Watched Videos",
      arguments: [
        getDvrArgument(),
        { name: "interval", label: "Interval", default: "once", description: "Check interval (m for minutes, h for hours). once for single run. 0 to kill" },
        { name: "healthchecks_io", label: "Healthchecks URL", default: "https://hc-ping.com/your_custom_uuid", description: "Optional healthchecks.io ping URL", optional: true },
      ],
    },
    {
      id: "logfilter",
      label: "Filter CDVR Logs",
      title: "Generate Filtered Channels DVR Log",
      arguments: [
        getDvrArgument(),
        { name: "lines", label: "Lines", default: "100", description: "Number of log lines to grab" },
        { name: "filter", label: "Filter", default: "none", description: "Grep filter (e.g., [ERR], Face the Nation). file://_.grep to load from file" },
      ],
    },
    {
      id: "fix_thumbnails",
      label: "Fix YouTube Thumbnails",
      title: "Fix YouTube Thumbnails",
      arguments: [
        getDvrArgument(),
        { name: "interval", label: "Interval", default: "once", description: "Run interval (m for minutes, h for hours). once for single run. 0 to kill" },
        { name: "healthchecks_io", label: "Healthchecks URL", default: "https://hc-ping.com/your_custom_uuid", description: "Optional healthchecks.io ping URL", optional: true },
      ],
    },
    {
      id: "generatem3u",
      label: "Generate Custom M3U Playlist",
      title: "Generate a Channels DVR M3U Playlist",
      arguments: [
        getDvrArgument(),
        { name: "source", label: "Source", default: "ANY", description: "ANY for all sources, or source name from settings" },
        { name: "collection", label: "Collection", default: "none", description: "Channel Collection name (none = all channels)" },
        { name: "bitrate", label: "Bitrate", default: "none", description: "none = default, x000 = Kbps, copy = remux only" },
        { name: "filter", label: "Filter", default: "none", description: "none, hd, favorites, or logos" },
        { name: "format", label: "Format", default: "hls", description: "hls or ts" },
        { name: "abr", label: "ABR", default: "true", description: "Adaptive Bitrate (true/false)" },
        { name: "duration", label: "Guide Duration", default: "none", description: "Guide data in seconds (604800 = 1 week)" },
      ],
    },
    {
      id: "stationid",
      label: "Gracenote Station IDs",
      title: "Find Gracenote Station IDs",
      arguments: [
        getDvrArgument(),
        { name: "station", label: "Station", placeholder: "HBO 2" },
      ],
    },
    {
      id: "listcomskipignore",
      label: "List Comskip Ignored Channels",
      title: "List Channels with Comskip Off",
      arguments: [
        getDvrArgument(),
      ],
    },
    {
      id: "logalerts",
      label: "Log Alerts",
      title: "E-Mail Custom Log Alerts",
      arguments: [
        getDvrArgument(),
        { name: "frequency", label: "Frequency", default: "2m", description: "Log check interval (m for minutes, h for hours). 0 to kill" },
        { name: "filter1", label: "Filter 1", default: "[DVR] Error", description: "First grep filter (none = not used)" },
        { name: "filter2", label: "Filter 2", default: "none", description: "Second grep filter" },
        { name: "filter3", label: "Filter 3", default: "none", description: "Third grep filter" },
        { name: "filter4", label: "Filter 4", default: "none", description: "Fourth grep filter" },
        { name: "filter5", label: "Filter 5", default: "none", description: "Fifth grep filter" },
        { name: "apprise_url", label: "Apprise URL", default: "olivetin://", description: "Apprise URL (olivetin:// = ALERT_EMAIL)" },
      ],
    },
    {
      id: "manualrecordings",
      label: "Manually Add Recordings",
      title: "Manually Add Recordings",
      arguments: [
        getDvrArgument(),
        { name: "name", label: "Name", placeholder: "Enter recording name", description: "The name you'd like used for the recording" },
        { name: "channel", label: "Channel", placeholder: "Enter channel number", description: "The channel number to use for the recording" },
        { name: "time", label: "Time", placeholder: "hh:mm or mm/dd/yyyy hh:mm", description: "Start time in 24h format, or with date" },
        { name: "duration", label: "Duration", placeholder: "Enter minutes", description: "The length of the recording in minutes" },
        { name: "summary", label: "Summary", default: "none", description: "A description of the recording (optional)", optional: true },
        { name: "genres", label: "Genres", default: "none", description: "Genre(s) - comma separated (optional)", optional: true },
        { name: "image", label: "Image URL", default: "https://tmsimg.fancybits.co/assets/p9467679_st_h6_aa.jpg", description: "An image URL to use for the recording", optional: true },
        {
          name: "type",
          label: "Type",
          description: "Recording type - choose TV Series or Movie",
          placeholder: "Select type...",
          options: [
            { display: "TV Series", value: "tv" },
            { display: "Movie", value: "movie" },
          ]
        },
      ],
    },
    {
      id: "markforrerecord",
      label: "Mark for Re-Recording",
      title: "Mark a Movie or Episode for Re-Recording",
      arguments: [
        getDvrArgument(),
        { name: "file_id", label: "File ID", placeholder: "Enter File ID", description: "Library - TV Shows/Movies - <name> - Options - View Details - File ID" },
      ],
    },
    {
      id: "cdvr_movie_library_to_csv",
      label: "Movies List CSV",
      title: "Create Movies List in CSV Format",
      arguments: [
        getDvrArgument(),
      ],
    },
    {
      id: "playonedl",
      label: "PlayOn EDL Creator from Chapters",
      title: "Create EDL File from PlayOn Recording Chapters",
      arguments: [
        getDvrArgument(),
        { name: "playon_path", label: "PlayOn Path", default: "Movies", description: "Path after dvr/PlayOn (e.g., TV/The Guardian)" },
        { name: "playon_mp4", label: "PlayOn MP4", placeholder: "The Guardian - S1E1 - Pilot.mp4", description: "MP4 filename or *.mp4 for all in path" },
      ],
    },
    {
      id: "remind",
      label: "Recording/Watch Reminders Onscreen",
      title: "Event Reminders for Upcoming Recordings",
      arguments: [
        getDvrArgument(),
        {
          name: "frequency",
          label: "Frequency",
          description: "Reminder check frequency in minutes. 0 to kill",
          default: "5",
          options: [
            { display: "0 (Stop)", value: "0" },
            { display: "5", value: "5" },
            { display: "10", value: "10" },
            { display: "20", value: "20" },
            { display: "30", value: "30" },
          ]
        },
        {
          name: "check_extra",
          label: "Extra Check Secs",
          description: "Extra seconds added to match window",
          default: "10",
          options: [
            { display: "10", value: "10" },
            { display: "20", value: "20" },
            { display: "30", value: "30" },
            { display: "60", value: "60" },
            { display: "120", value: "120" },
          ]
        },
        {
          name: "padding_key",
          label: "Padding Key",
          description: "Seconds before/after DVR job to trigger reminder",
          default: "10",
          options: [
            { display: "10", value: "10" },
            { display: "30", value: "30" },
          ]
        },
        { name: "apprise_url", label: "Apprise URL", default: "channels://", description: "Notification URL (channels:// = CHANNELS_CLIENTS)" },
        {
          name: "delete_job",
          label: "Delete Job",
          description: "Delete DVR job after notification",
          default: "false",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "channel_change", label: "Channel Change Client", default: "none", description: "Client hostname/IP for channel change (none = disabled)" },
      ],
    },
    {
      id: "marknocommercials",
      label: "Remove Comskip Markers",
      title: "Remove Comskip Markers from a Recording",
      arguments: [
        getDvrArgument(),
        { name: "file_id", label: "File ID", placeholder: "Enter File ID", description: "Library - TV Shows/Movies - <name> - Options - View Details - File ID" },
      ],
    },
    {
      id: "edlstrip",
      label: "Remove Commercials based on EDL",
      title: "Remove Commercials Based on an EDL File",
      arguments: [
        getDvrArgument(),
        { name: "input_path", label: "Input Path", default: "Movies", description: "Path relative to mounted dvr (e.g., TV/The Closer)" },
        { name: "input_filename", label: "Input Filename", placeholder: "Wild (2014) 2023-06-26-1900", description: "Recording filename (no .mpg extension)" },
        { name: "output_path", label: "Output Path", default: "Movies", description: "Output path relative to mounted dvr" },
        { name: "output_filename", label: "Output Filename", placeholder: "Wild (2014)", description: "Output filename (no .mkv extension)" },
      ],
    },
    {
      id: "restartshutdown",
      label: "Restart/Shutdown Server",
      title: "Restart or Shutdown a Channels DVR Server",
      arguments: [
        getDvrArgument(),
        {
          name: "action",
          label: "Action",
          description: "Force a restart or shutdown - current recordings will be terminated!",
          placeholder: "Select action...",
          options: [
            { display: "Restart", value: "force/restart" },
            { display: "Shutdown", value: "halt" },
          ]
        },
      ],
    },
    {
      id: "scanlocalcontent",
      label: "Scan/Prune Local Content",
      title: "Scan/Prune Local Content",
      arguments: [
        getDvrArgument(),
        {
          name: "action",
          label: "Action",
          description: "Scan or Prune local content",
          placeholder: "Select action...",
          options: [
            { display: "Scan", value: "scan" },
            { display: "Prune", value: "imports/prune" },
          ]
        },
      ],
    },
    {
      id: "pingcdvr",
      label: "Scheduled CDVR Server Ping",
      title: "Ping Channels DVR Server",
      arguments: [
        getDvrArgument(),
        { name: "interval", label: "Interval", default: "30m", description: "Ping interval (m for minutes, h for hours). once for single run. 0 to kill" },
        { name: "healthchecks_io", label: "Healthchecks URL", default: "https://hc-ping.com/your_custom_uuid", description: "Optional healthchecks.io ping URL", optional: true },
      ],
    },
    {
      id: "notifications",
      label: "Send Clients an Onscreen Message",
      title: "Send Message to Defined Channels Clients",
      arguments: [
        { name: "title", label: "Title", placeholder: "Enter message title", description: "Message title to send to all Channels DVR Clients" },
        { name: "message", label: "Message", placeholder: "Enter message body", description: "Message body" },
        { name: "duration", label: "Duration", placeholder: "Enter seconds", description: "Message duration in seconds" },
      ],
    },
    {
      id: "channels_to_csv_awk",
      label: "Single Channel Sources List",
      title: "List Sources for a Single Channel",
      arguments: [
        getDvrArgument(),
        { name: "channel", label: "Channel", placeholder: "hbo.*2", description: "Channel name (case insensitive, wildcard supported)" },
      ],
    },
    {
      id: "llc2metadata",
      label: "Update Metadata from LLC",
      title: "Update Commercials Metadata from LosslessCut LLC File",
      arguments: [
        getDvrArgument(),
        { name: "file_id", label: "File ID", placeholder: "Enter File ID", description: "DVR - Manage - <show> - <episode> - Options - View Details - File ID" },
      ],
    },
    {
      id: "updateprerelease",
      label: "Update to Pre-Release Automatically",
      title: "Keep CDVR Server Updated to Latest Pre-Release",
      arguments: [
        getDvrArgument(),
        { name: "interval", label: "Interval", default: "once", description: "Check interval (m for minutes, h for hours). once for single run. 0 to kill" },
        { name: "healthchecks_io", label: "Healthchecks URL", default: "https://hc-ping.com/your_custom_uuid", description: "Optional healthchecks.io ping URL", optional: true },
      ],
    },
    {
      id: "kisterupdates",
      label: "YouTube Live Manifest Updater",
      title: "Live YouTube Channel Manifest URL Updater",
      arguments: [
        getDvrArgument(),
        { name: "frequency", label: "Frequency", default: "5h", description: "Update interval (m for minutes, h for hours). 0 to kill" },
        { name: "channel_source_name", label: "Source Name", default: "YouTube Live", description: "Custom Channels Source name" },
        { name: "m3u_name", label: "M3U Filename", default: "YouTubeLive.m3u", description: "M3U file in data directory" },
      ],
    },
    {
      id: "youtube-process",
      label: "YouTube TubeArchivist Processor",
      title: "Tube Archivist CDVR Processor",
      arguments: [
        getDvrArgument(),
        { name: "frequency", label: "Frequency", default: "12h", description: "Processing interval (m for minutes, h for hours). once for single run. 0 to kill" },
        { name: "youtube_api_key", label: "YouTube API Key", default: "none", description: "Required. Your YouTube API Key" },
        { name: "apprise_url", label: "Apprise URL", default: "none", description: "Optional notification URL" },
        { name: "delete_after", label: "Delete After Days", default: "none", description: "Remove files older than x days (none = disabled)" },
        { name: "video_directory", label: "Video Directory", default: "tubearchivist", description: "Folder with TA downloads relative to TUBEARCHIVIST env" },
        { name: "channels_directory", label: "Channels Directory", default: "Imports/Videos", description: "Destination folder relative to TUBEARCHIVIST env" },
      ],
    },
  ];

  // One-Click project deployment actions (sorted alphabetically by label, Delete at bottom)
  const ONE_CLICK_ACTIONS = [
    {
      id: "adbtuner",
      label: "ADBTuner",
      title: "Create an ADBTuner Stack in Portainer",
      arguments: [
        getDvrArgument(),
        {
          name: "TAG",
          label: "Tag",
          description: "The version of the container you'd like to run",
          default: "stable",
          options: [
            { display: "stable", value: "stable" },
            { display: "development", value: "development" },
          ]
        },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "HOST_PORT", label: "Host Port", default: "5592", description: "Use recommended port, or change if already in use" },
        { name: "STREAM_TIMEOUT", label: "Stream Timeout", default: "8", description: "Seconds of inactivity before ADBTuner stops streaming. Default is 8 seconds." },
        { name: "HOST_VOLUME", label: "Host Volume", default: "adbtuner_config", description: "Filename for Docker volume" },
      ],
    },
    {
      id: "adbtuner_directv_grabber",
      label: "ADBTuner DirecTV JSON",
      title: "Create an ADBTuner DirecTV JSON and its Channel Lineup",
      arguments: [
        getDvrArgument(),
        { name: "ADBTUNER_HOST", label: "ADBTuner Host", default: "${PORTAINER_HOST}", description: "Hostname or IP of host running ADBTuner" },
        { name: "ADBTUNER_PORT", label: "ADBTuner Port", default: "5592", description: "Port number ADBTuner is available on" },
        { name: "CURL_COMMAND", label: "Curl Command", placeholder: "Paste your DirecTV curl command", description: "Custom curl command to grab your DirecTV channel lineup" },
        { name: "CUSTOM_CONFIG", label: "Custom Config", placeholder: "Optional ADBTuner Custom Config JSON", description: "Paste ADBTuner Custom Config (with curly braces)", optional: true },
        {
          name: "DIRECTV_REMOVE",
          label: "Remove Existing",
          description: "Remove existing ADBTuner DirecTV channels first",
          default: "true",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "DTV_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
        {
          name: "DTV_CLIENT",
          label: "Client Type",
          description: "Streaming method or device type",
          default: "dtvnow://deeplink.directvnow.com/play/channel/",
          options: [
            { display: "App", value: "dtvnow://deeplink.directvnow.com/play/channel/" },
            { display: "Osprey", value: "https://deeplink.directvnow.com/tune/live/channel/" },
          ]
        },
      ],
    },
    {
      id: "adbtuner_sling_grabber",
      label: "ADBTuner Sling JSON",
      title: "Create an ADBTuner Sling JSON and its Channel Lineup",
      arguments: [
        getDvrArgument(),
        { name: "ADBTUNER_HOST", label: "ADBTuner Host", default: "${PORTAINER_HOST}", description: "Hostname or IP of host running ADBTuner" },
        { name: "ADBTUNER_PORT", label: "ADBTuner Port", default: "5592", description: "Port number ADBTuner is available on" },
        { name: "CURL_COMMAND", label: "Curl Command", placeholder: "Paste your Sling curl command", description: "Custom curl command to grab your Sling channel lineup" },
        {
          name: "CONFIG_NAME",
          label: "Config Name",
          description: "Choose a standard ADBTuner config, or Custom",
          default: "8ec77d65-30d6-46a3-8045-282571cff8d8",
          options: [
            { display: "Deep Links (default)", value: "8ec77d65-30d6-46a3-8045-282571cff8d8" },
            { display: "Deep Links - Show Tuning", value: "92c0c532-aa12-4d18-abbd-72e4a9cec15c" },
            { display: "Deep Links - Compatibility", value: "bb353259-17e0-4b38-a328-8629fb1ec2ca" },
            { display: "Compatibility - Show Tuning", value: "c513c18d-19bd-47f0-9bff-4baba2a8c4cd" },
            { display: "Custom (Paste the config into the CUSTOM_CONFIG field)", value: "custom" },
          ]
        },
        { name: "CUSTOM_CONFIG", label: "Custom Config", placeholder: "Optional ADBTuner Custom Config JSON", description: "Paste ADBTuner Custom Config (with curly braces)", optional: true },
        {
          name: "SLING_REMOVE",
          label: "Remove Existing",
          description: "Remove existing ADBTuner Sling channels first",
          default: "true",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "SLING_START_CHAN", label: "Start Channel", default: "12000", description: "Starting channel number for Sling" },
      ],
    },
    {
      id: "ah4c",
      label: "ah4c (AndroidHDMI-for-Channels)",
      title: "Create an ah4c Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "DOCKER_RUNTIME", label: "Docker Runtime", default: "runc", description: "Closed captions only. Set to nvidia for an NVIDIA GPU with the CUDA engine build (requires NVIDIA container toolkit)", options: [{ display: "runc", value: "runc" }, { display: "nvidia", value: "nvidia" }] },
        { name: "GPU_DEVICE", label: "GPU Device", default: "/dev/null", description: "Closed captions only. Set to /dev/dri to let the Vulkan engine build use an Intel or AMD GPU", options: [{ display: "/dev/null", value: "/dev/null" }, { display: "/dev/dri", value: "/dev/dri" }] },
        { name: "HOST_PORT", label: "Host Port", default: "7654", description: "Port for ah4c" },
        { name: "IPADDRESS", label: "IP Address", default: "${PORTAINER_HOST}:7654", description: "Hostname/IP of this ah4c extension for M3U" },
        { name: "NUMBER_TUNERS", label: "Number of Tuners", default: "2", description: "Number of tuners (1-9)" },
        { name: "TUNER1_IP", label: "Tuner 1 IP", default: "firestick-rack1:5555", description: "Streaming device #1 hostname:port" },
        { name: "ENCODER1_URL", label: "Encoder 1 URL", default: "http://encoder_48007/0.ts", description: "Full URL for tuner #1" },
        { name: "TUNER2_IP", label: "Tuner 2 IP", default: "#", description: "Streaming device #2 hostname:port (# for none)" },
        { name: "ENCODER2_URL", label: "Encoder 2 URL", default: "#", description: "Full URL for tuner #2 (# for none)" },
        { name: "TUNER3_IP", label: "Tuner 3 IP", default: "#", description: "Streaming device #3 hostname:port (# for none)" },
        { name: "ENCODER3_URL", label: "Encoder 3 URL", default: "#", description: "Full URL for tuner #3 (# for none)" },
        { name: "TUNER4_IP", label: "Tuner 4 IP", default: "#", description: "Streaming device #4 hostname:port (# for none)" },
        { name: "ENCODER4_URL", label: "Encoder 4 URL", default: "#", description: "Full URL for tuner #4 (# for none)" },
        { name: "TUNER5_IP", label: "Tuner 5 IP", default: "#", description: "Streaming device #5 hostname:port (# for none)" },
        { name: "ENCODER5_URL", label: "Encoder 5 URL", default: "#", description: "Full URL for tuner #5 (# for none)" },
        { name: "TUNER6_IP", label: "Tuner 6 IP", default: "#", description: "Streaming device #6 hostname:port (# for none)" },
        { name: "ENCODER6_URL", label: "Encoder 6 URL", default: "#", description: "Full URL for tuner #6 (# for none)" },
        { name: "TUNER7_IP", label: "Tuner 7 IP", default: "#", description: "Streaming device #7 hostname:port (# for none)" },
        { name: "ENCODER7_URL", label: "Encoder 7 URL", default: "#", description: "Full URL for tuner #7 (# for none)" },
        { name: "TUNER8_IP", label: "Tuner 8 IP", default: "#", description: "Streaming device #8 hostname:port (# for none)" },
        { name: "ENCODER8_URL", label: "Encoder 8 URL", default: "#", description: "Full URL for tuner #8 (# for none)" },
        { name: "TUNER9_IP", label: "Tuner 9 IP", default: "#", description: "Streaming device #9 hostname:port (# for none)" },
        { name: "ENCODER9_URL", label: "Encoder 9 URL", default: "#", description: "Full URL for tuner #9 (# for none)" },
        { name: "STREAMER_APP", label: "Streamer App", default: "scripts/firetv/directv", description: "scripts/streamer/app path" },
        { name: "PYATV", label: "Use pyatv", default: "false", description: "Set to true to run pyatv at container start for Apple TV tuners, instead of the default adb-based docker-start.sh", options: [{ display: "true", value: "true" }, { display: "false", value: "false" }] },
        { name: "CHANNELSIP", label: "Channels IP", default: "media-server8", description: "Hostname/IP of Channels DVR server" },
        { name: "FASTCHANNELS_URL", label: "FastChannels URL", placeholder: "Optional - for firetv/fastchannels scripts", description: "Base URL of your FastChannels container, so the firetv/fastchannels scripts can use its built-in ah4c integration to tune", optional: true },
        { name: "ALERT_SMTP_SERVER", label: "SMTP Server", default: "smtp.gmail.com:587", description: "SMTP server for alerts (# for none)" },
        { name: "ALERT_AUTH_SERVER", label: "Auth Server", default: "smtp.gmail.com", description: "Auth server for email (# for none)" },
        { name: "ALERT_EMAIL_FROM", label: "Email From", default: "#", description: "Alert email sender (# for none)" },
        { name: "ALERT_EMAIL_PASS", label: "Email Password", default: "#", description: "App-specific email password (# for none)" },
        { name: "ALERT_EMAIL_TO", label: "Email To", default: "#", description: "Alert email recipient (# for none)" },
        { name: "ALERT_WEBHOOK_URL", label: "Alert Webhook URL", placeholder: "Optional - blank disables it", description: "URL to GET when an alert fires; put $reason in the URL for the URL-encoded message", optional: true },
        { name: "LIVETV_ATTEMPTS", label: "LiveTV Attempts", placeholder: "Optional", description: "For FireTV Live Guide tuning only, max attempts to find desired channel", optional: true },
        { name: "CREATE_M3US", label: "Create M3Us", default: "false", description: "Set to true to create device-specific M3Us for Amazon Prime Premium channels (requires FireTV)", options: [{ display: "true", value: "true" }, { display: "false", value: "false" }] },
        { name: "UPDATE_SCRIPTS", label: "Update Scripts", default: "true", description: "Set to true to update sample and STREAMER_APP scripts whether they exist or not", options: [{ display: "true", value: "true" }, { display: "false", value: "false" }] },
        { name: "UPDATE_M3US", label: "Update M3Us", default: "true", description: "Set to true to update sample M3Us whether they exist or not", options: [{ display: "true", value: "true" }, { display: "false", value: "false" }] },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "SPEED_MODE", label: "Speed Mode", default: "false", description: "Set to false to close target streaming app after each tuning cycle (limited script support)", options: [{ display: "true", value: "true" }, { display: "false", value: "false" }] },
        { name: "KEEP_WATCHING", label: "Keep Watching", default: "4h", description: "Delay before resending tuning deeplink to prevent 'Are you still watching?' (e.g. 4h, 240m)" },
        { name: "AUTOCROP_CHANNELS", label: "Autocrop Channels", placeholder: "Optional - space-separated channel numbers", description: "Channels with black borders to autocrop (requires LinkPi Encoder)", optional: true },
        { name: "LINKPI_HOSTNAME", label: "LinkPi Hostname", placeholder: "Optional - for AUTOCROP_CHANNELS", description: "Hostname or IP of your LinkPi encoder", optional: true },
        { name: "LINKPI_USERNAME", label: "LinkPi Username", placeholder: "Optional - for AUTOCROP_CHANNELS", description: "LinkPi encoder username", optional: true },
        { name: "LINKPI_PASSWORD", label: "LinkPi Password", placeholder: "Optional - for AUTOCROP_CHANNELS", description: "LinkPi encoder password", optional: true },
        { name: "USER_SCRIPT", label: "User Script", placeholder: "Optional - custom script to run at container start", description: "A custom user script to run at container start. If in /HOST_DIR/olivetin, only the filename is needed", optional: true },
        { name: "NULL_FRAME_INSERTION", label: "Null Frame Insertion", default: "false", description: "Set to true to fill encoder stalls with MPEG-TS NULL packets (PID 0x1FFF) so the DVR never sees a zero-byte gap mid-recording", options: [{ display: "true", value: "true" }, { display: "false", value: "false" }] },
        { name: "PLAYBACK_DETECTION", label: "Playback Detection", default: "false", description: "Set to true to hold the stream until audio/picture are detected, then start on a keyframe (requires adb; network tuners only)", options: [{ display: "true", value: "true" }, { display: "false", value: "false" }] },
        { name: "PLAYBACK_STATIC_TIMEOUT", label: "Playback Static Timeout", placeholder: "Optional - for PLAYBACK_DETECTION", description: "Only used with PLAYBACK_DETECTION=true. Seconds before falling back to motion-only gating. Default 2 suits Ospreys; DirecTV needs more", optional: true },
        { name: "PLAYBACK_DELAY", label: "Playback Delay", placeholder: "Optional - blank disables it", description: "Hold every tune this long so a slow app still records in time. Accepts seconds or 30s/1m, capped at 10m. Network tuners only", optional: true },
        { name: "PREROLL_FILE", label: "Preroll File", placeholder: "Optional - blank uses the default", description: "Video or still image shown during a PLAYBACK_DELAY/PLAYBACK_DETECTION hold instead of NULL packets. Anything ffmpeg reads", optional: true },
        { name: "ENCODER_CODEC", label: "Encoder Codec", default: "h264", description: "Video codec your encoder outputs. Filler/pre-roll must match it or playback won't cross to the program", options: [{ display: "h264", value: "h264" }, { display: "h265", value: "h265" }] },
        { name: "HEARTBEAT_INTERVAL", label: "Heartbeat Interval", default: "0", description: "In supported scripts (osprey), seconds between keepalive keyevents to stop the app's UI inactivity timer resetting the stream. 0 disables" },
        { name: "NVIDIA_VISIBLE_DEVICES", label: "NVIDIA Visible Devices", placeholder: "Optional - closed captions only", description: "Set to all alongside DOCKER_RUNTIME=nvidia to expose an NVIDIA GPU. Empty means no GPU and is the default", optional: true },
        { name: "NVIDIA_DRIVER_CAPABILITIES", label: "NVIDIA Driver Capabilities", placeholder: "Optional - closed captions only", description: "Set to compute,utility when using an NVIDIA GPU, so the driver the CUDA engine build needs is passed in", optional: true },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
        { name: "CDVR_M3U_NAME", label: "M3U Filename", default: "directv.m3u", description: "M3U file name for CDVR Custom Channels" },
        {
          name: "AH4C_CONTAINER",
          label: "Container Number",
          description: "For multiple ah4c containers on same host, append this number to stack/container/path names (# for none)",
          default: "#",
          options: [
            { display: "#", value: "#" },
            { display: "1", value: "1" }, { display: "2", value: "2" }, { display: "3", value: "3" },
            { display: "4", value: "4" }, { display: "5", value: "5" }, { display: "6", value: "6" },
            { display: "7", value: "7" }, { display: "8", value: "8" }, { display: "9", value: "9" },
            { display: "0", value: "0" },
          ]
        },
      ],
    },
    {
      id: "ah4c-minimal",
      label: "ah4c (Minimal / WebUI Settings)",
      title: "Create an ah4c Stack in Portainer (Minimal / WebUI Settings)",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "DOCKER_RUNTIME", label: "Docker Runtime", default: "runc", description: "Closed captions only. Set to nvidia for an NVIDIA GPU with the CUDA engine build (requires NVIDIA container toolkit)", options: [{ display: "runc", value: "runc" }, { display: "nvidia", value: "nvidia" }] },
        { name: "GPU_DEVICE", label: "GPU Device", default: "/dev/null", description: "Closed captions only. Set to /dev/dri to let the Vulkan engine build use an Intel or AMD GPU", options: [{ display: "/dev/null", value: "/dev/null" }, { display: "/dev/dri", value: "/dev/dri" }] },
        { name: "HOST_PORT", label: "Host Port", default: "7654", description: "Port for ah4c" },
        { name: "NVIDIA_VISIBLE_DEVICES", label: "NVIDIA Visible Devices", placeholder: "Optional - closed captions only", description: "Set to all alongside DOCKER_RUNTIME=nvidia to expose an NVIDIA GPU. Empty means no GPU and is the default", optional: true },
        { name: "NVIDIA_DRIVER_CAPABILITIES", label: "NVIDIA Driver Capabilities", placeholder: "Optional - closed captions only", description: "Set to compute,utility when using an NVIDIA GPU, so the driver the CUDA engine build needs is passed in", optional: true },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        {
          name: "AH4C_CONTAINER",
          label: "Container Number",
          description: "For multiple ah4c containers on same host, append this number to stack/container/path names (# for none)",
          default: "#",
          options: [
            { display: "#", value: "#" },
            { display: "1", value: "1" }, { display: "2", value: "2" }, { display: "3", value: "3" },
            { display: "4", value: "4" }, { display: "5", value: "5" }, { display: "6", value: "6" },
            { display: "7", value: "7" }, { display: "8", value: "8" }, { display: "9", value: "9" },
            { display: "0", value: "0" },
          ]
        },
      ],
    },
    {
      id: "ah4c_directv_grabber",
      label: "ah4c DirecTV M3U",
      title: "Create an ah4c DirecTV M3U",
      arguments: [
        { name: "CURL_COMMAND", label: "Curl Command", placeholder: "Paste your DirecTV curl command", description: "Custom curl command to grab your specific DirecTV channel lineup" },
        {
          name: "URL_STYLE",
          label: "URL Style",
          description: "The type of ah4c URL to be generated in the M3U for each channel",
          default: "true",
          options: [
            { display: "Deep Links", value: "true" },
            { display: "Channel Numbers", value: "false" },
          ],
        },
      ],
    },
    {
      id: "cc4c",
      label: "cc4c (ChromeCapture-for-Channels)",
      title: "Create a cc4c Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "5589", description: "Use recommended port, or change if already in use" },
        { name: "CC4C_PORT", label: "CC4C Port", default: "5589", description: "Port for the server inside the container" },
        { name: "HOST_VNC_PORT", label: "VNC Port", default: "5900", description: "VNC port for entering credentials" },
        { name: "VIDEO_BITRATE", label: "Video Bitrate", default: "6000000", description: "Video bitrate in bits per second" },
        { name: "AUDIO_BITRATE", label: "Audio Bitrate", default: "256000", description: "Audio bitrate in bits per second" },
        { name: "FRAMERATE", label: "Framerate", default: "30", description: "Minimum frame rate" },
        { name: "VIDEO_WIDTH", label: "Video Width", default: "1920", description: "Video width in pixels" },
        { name: "VIDEO_HEIGHT", label: "Video Height", default: "1080", description: "Video height in pixels" },
        {
          name: "VIDEO_CODEC",
          label: "Video Codec",
          description: "Video codec to use",
          default: "h264_nvenc",
          options: [
            { display: "h264_nvenc", value: "h264_nvenc" },
            { display: "h264_qsv", value: "h264_qsv" },
            { display: "h264_amf", value: "h264_amf" },
            { display: "h264_vaapi", value: "h264_vaapi" },
          ]
        },
        {
          name: "AUDIO_CODEC",
          label: "Audio Codec",
          description: "Audio codec to use",
          default: "aac",
          options: [
            { display: "aac", value: "aac" },
            { display: "opus", value: "opus" },
          ]
        },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        {
          name: "DEVICES",
          label: "Devices",
          description: "Intel Quick Sync support",
          default: "#",
          options: [
            { display: "/dev/dri", value: "true" },
            { display: "none", value: "#" },
          ]
        },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
        {
          name: "M3U_TEXT",
          label: "M3U Text Source",
          description: "Add an additional text M3U source (Weatherscan is added automatically)",
          default: "none",
          options: [
            { display: "none", value: "none" },
            { display: "Sling StarzEncore", value: "sling_starzencore" },
          ]
        },
      ],
    },
    {
      id: "channels-remote-plus",
      label: "Channels-App-Remote-Plus",
      title: "Create a Channels-App-Remote-Plus Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "5000", description: "Use recommended port, or change if already in use" },
      ],
    },
    {
      id: "channels-collection-manager",
      label: "Channels-Collection-Manager",
      title: "Create a Channels-Collection-Manager Stack in Portainer",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "HOST_PORT", label: "Host Port", default: "5000", description: "Use recommended port, or change if already in use" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data. Sub-directory will be channels-collection-manager" },
      ],
    },
    {
      id: "channels-dvr",
      label: "Channels-DVR",
      title: "Create a Channels DVR Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "tve", description: "The version of the container (latest or tve)" },
        { name: "HOST_PORT", label: "Host Port", default: "8089", description: "Use recommended port, or change if already in use" },
        { name: "CHANNELS_PORT", label: "Channels Port", default: "8089", description: "Port number when using host mode" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        { name: "DVR_SHARE", label: "DVR Share", default: "/mnt/dvr", description: "Volume name or path to DVR files" },
        { name: "DVR_CONTAINER_DIR", label: "Container Dir", default: "/shares/DVR", description: "Directory inside container for DVR files" },
        { name: "VOL_EXTERNAL", label: "Volume External", default: "#", description: "Set to true if volume managed separately (# for none)" },
        { name: "VOL_NAME", label: "Volume Name", default: "#", description: "Filesystem name for Docker volume (# for none)" },
        {
          name: "NETWORK_MODE",
          label: "Network Mode",
          description: "Use host for LAN discovery, bridge otherwise",
          default: "#",
          options: [
            { display: "bridge", value: "#" },
            { display: "host", value: "host" },
          ]
        },
        {
          name: "DEVICES",
          label: "Devices",
          description: "Intel Quick Sync support for transcoding",
          default: "#",
          options: [
            { display: "/dev/dri", value: "true" },
            { display: "none", value: "#" },
          ]
        },
        {
          name: "CDVR_CONTAINER",
          label: "Container Number",
          description: "For multiple CDVR containers on same host",
          default: "#",
          options: [
            { display: "#", value: "#" },
            { display: "1", value: "1" },
            { display: "2", value: "2" },
            { display: "3", value: "3" },
          ]
        },
      ],
    },
    {
      id: "channels-manager",
      label: "Channels-Manager",
      title: "Create a Channels-Manager Stack in Portainer",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "HOST_PORT", label: "Host Port", default: "8090", description: "Use recommended port, or change if already in use" },
      ],
    },
    {
      id: "channelwatch",
      label: "ChannelWatch",
      title: "Create a ChannelWatch Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8501", description: "Use recommended port, or change if already in use" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "CHANNELWATCH_KEY", label: "ChannelWatch Key", default: "#", description: "Secret key to encrypt/decrypt sensitive data. Leave as # to auto-generate" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data. Sub-directory will be channelwatch" },
      ],
    },
    {
      id: "debuglogs",
      label: "Debug Log Viewer",
      title: "Project One-Click Actions Debug Log Viewer",
      arguments: [
        {
          name: "action",
          label: "Action",
          description: "Select the One-Click Action to view debug log",
          placeholder: "Select action...",
          options: [
            { display: "ADBTuner", value: "adbtuner" },
            { display: "ADBTuner DirecTV", value: "adbtuner_directv_grabber" },
            { display: "ADBTuner Sling", value: "adbtuner_sling_grabber" },
            { display: "ah4c", value: "ah4c" },
            { display: "ah4c (Minimal)", value: "ah4c-minimal" },
            { display: "ah4c DirecTV", value: "ah4c_directv_grabber" },
            { display: "Channels-App-Remote-Plus", value: "channels-app-remote-plus" },
            { display: "Channels-Collection-Manager", value: "channels-collection-manager" },
            { display: "Channels DVR", value: "channels-dvr" },
            { display: "Channels-Manager", value: "channels-manager" },
            { display: "cc4c", value: "cc4c" },
            { display: "ChannelWatch", value: "channelwatch" },
            { display: "EPlusTV", value: "eplustv" },
            { display: "ESPN4cc4c", value: "espn4cc4c" },
            { display: "FastChannels", value: "fastchannels" },
            { display: "FileBot", value: "filebot" },
            { display: "FrndlyTV-for-Channels", value: "frndlytv-for-channels" },
            { display: "FruitDeepLinks", value: "fruitdeeplinks" },
            { display: "FruitDeepLinks ADBTuner Lanes", value: "fruitadbt" },
            { display: "MediaInfo", value: "mediainfo" },
            { display: "mlbserver", value: "mlbserver" },
            { display: "Native ADBTuner Channels", value: "nativeadbt" },
            { display: "Organizr", value: "organizr" },
            { display: "Pinchflat", value: "pinchflat" },
            { display: "Plex-for-Channels", value: "plex-for-channels" },
            { display: "Pluto-for-Channels", value: "pluto-for-channels" },
            { display: "PrismCast", value: "prismcast" },
            { display: "Roku-Channels-Bridge", value: "roku-channels-bridge" },
            { display: "Samsung-TVPlus", value: "samsung-tvplus-for-channels" },
            { display: "Stream Link Manager", value: "slm" },
            { display: "Threadfin", value: "threadfin" },
            { display: "TubeArchivist", value: "tubearchivist" },
            { display: "Tubi-for-Channels", value: "tubi-for-channels" },
            { display: "TV-Logo-Manager", value: "tv-logo-manager" },
            { display: "VLC-Bridge-Fubo", value: "vlc-bridge-fubo" },
            { display: "VLC-Bridge-PBS", value: "vlc-bridge-pbs" },
            { display: "Watchtower", value: "watchtower" },
            { display: "WeatherStar 4000+", value: "weatherstar4k" },
            { display: "ws-scrcpy", value: "ws-scrcpy" },
            { display: "Youtub3r", value: "youtub3r" },
            { display: "One-Click Delete", value: "one-click_delete" },
          ]
        },
      ],
    },
    {
      id: "dockercompose",
      label: "Docker-Compose Examples",
      title: "Docker-Compose Examples for CDVR & Related Extensions",
      arguments: [
        {
          name: "project",
          label: "Project",
          description: "Select project for Docker-Compose example",
          placeholder: "Select project...",
          options: [
            { display: "ADBTuner", value: "adbtuner" },
            { display: "ah4c", value: "ah4c" },
            { display: "ah4c (Minimal)", value: "ah4c-minimal" },
            { display: "cc4c", value: "cc4c" },
            { display: "ChannelWatch", value: "channelwatch" },
            { display: "EPlusTV", value: "eplustv" },
            { display: "FileBot", value: "filebot" },
            { display: "FrndlyTV-for-Channels", value: "frndlytv-for-channels" },
            { display: "MediaInfo", value: "mediainfo" },
            { display: "mlbserver", value: "mlbserver" },
            { display: "OliveTin-for-Channels", value: "olivetin-for-channels" },
            { display: "Organizr", value: "organizr" },
            { display: "Plex-for-Channels", value: "plex-for-channels" },
            { display: "Pluto-for-Channels (jonmaddox)", value: "pluto" },
            { display: "Pluto-for-Channels (joagomez)", value: "pluto-for-channels" },
            { display: "PrismCast", value: "prismcast" },
            { display: "Roku-Channels-Bridge", value: "roku-channels-bridge" },
            { display: "Samsung-TVPlus-for-Channels", value: "samsung-tvplus-for-channels" },
            { display: "Stirr-for-Channels", value: "stirr-for-channels" },
            { display: "Stream-Link-Manager", value: "slm" },
            { display: "Tailscale", value: "tailscale" },
            { display: "Threadfin", value: "threadfin" },
            { display: "TubeArchivist", value: "tubearchivist" },
            { display: "Tubi-for-Channels", value: "tubi-for-channels" },
            { display: "VLC-Bridge-PBS", value: "vlc-bridge-pbs" },
            { display: "VLC-Bridge-Fubo", value: "vlc-bridge-fubo" },
            { display: "Watchtower", value: "watchtower" },
          ]
        },
      ],
    },
    {
      id: "eplustv",
      label: "EPlusTV",
      title: "Create an EPlusTV Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8020", description: "Use recommended port, or change if already in use" },
        { name: "START_CHANNEL", label: "Start Channel", default: "1", description: "What the first channel number should be" },
        { name: "NUM_OF_CHANNELS", label: "Num of Channels", default: "200", description: "How many channels to create" },
        { name: "LINEAR_CHANNELS", label: "Linear Channels", default: "false", description: "Break out dedicated linear channels" },
        { name: "BASE_URL", label: "Base URL", default: "default", description: "Keep as default, or set for reverse proxy" },
        { name: "PROXY_SEGMENTS", label: "Proxy Segments", default: "false", description: "Proxy keyed *.ts files" },
        { name: "PUID", label: "PUID", default: "1000", description: "User ID for permissions" },
        { name: "PGID", label: "PGID", default: "1000", description: "Group ID for permissions" },
        { name: "PORT", label: "API Port", default: "8000", description: "Port the API will be served on" },
        { name: "HOST_VOLUME", label: "Host Volume", default: "eplustv_config", description: "Filename for Docker volume" },
      ],
    },
    {
      id: "espn4cc4c",
      label: "ESPN4cc4c",
      title: "Create an ESPN4cc4c Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "HOST_PORT", label: "Host Port", default: "8094", description: "Use recommended port, or change if already in use" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "VC_RESOLVER_BASE", label: "Base URL", default: "http://${PORTAINER_HOST}:8094", description: "Base URL for this project" },
        { name: "CC_HOST", label: "cc4c Host", default: "cc4c", description: "Hostname/IP for cc4c (or leave as cc4c)" },
        { name: "CC_PORT", label: "cc4c Port", default: "5589", description: "Port for cc4c" },
        { name: "CH4C_HOST", label: "ch4c Host", default: "ch4c", description: "Hostname/IP for ch4c (or leave as ch4c)" },
        { name: "CH4C_PORT", label: "ch4c Port", default: "2442", description: "Port for ch4c" },
        { name: "LANES", label: "Lanes", default: "40", description: "Number of virtual channels for ESPN+ events" },
        {
          name: "EXCLUDE_REAIR",
          label: "Exclude Re-Airs",
          description: "Re-Airs cannot be viewed via ADBTuner deeplinks",
          default: "true",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "HOST_DIR", label: "Host Dir", default: "/data/espn4cc4c", description: "Parent directory for persistent data" },
        {
          name: "ESPN4cc4c_SOURCE",
          label: "cc4c Source",
          description: "Create CDVR Custom Channels Source via cc4c",
          default: "false",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "CC4C_START_CHAN", label: "cc4c Start Chan", default: "#", description: "Override cc4c M3U channel numbers. Use # for default" },
        {
          name: "ESPN4ch4c_SOURCE",
          label: "ch4c Source",
          description: "Create CDVR Custom Channels Source via ch4c",
          default: "false",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "CH4C_START_CHAN", label: "ch4c Start Chan", default: "#", description: "Override ch4c M3U channel numbers. Use # for default" },
      ],
    },
    {
      id: "fastchannels",
      label: "FastChannels",
      title: "Create a FastChannels Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain). Separate multiple domains with spaces" },
        { name: "HOST_PORT", label: "Host Port", default: "5523", description: "Use recommended port, or change if already in use" },
        { name: "DOCKER_RUNTIME", label: "Docker Runtime", default: "runc", description: "Built-in Capture only. Set to nvidia for an NVIDIA GPU (requires NVIDIA container toolkit on Linux)", options: [{ display: "runc", value: "runc" }, { display: "nvidia", value: "nvidia" }] },
        { name: "GPU_DEVICE", label: "GPU Device", default: "/dev/null", description: "Built-in Capture only. Set to /dev/dri for an Intel or AMD GPU on Linux or Windows. Device must exist on the host", options: [{ display: "/dev/null", value: "/dev/null" }, { display: "/dev/dri", value: "/dev/dri" }, { display: "/dev/dri/renderD128", value: "/dev/dri/renderD128" }, { display: "/dev/dri/renderD129", value: "/dev/dri/renderD129" }] },
        { name: "GPU_DEVICE2", label: "GPU Device 2", default: "/dev/null", description: "Built-in Capture on Windows Intel or AMD only. Set to /dev/dxg with GPU_DEVICE=/dev/dri and WSL_LIB_DIR=/usr/lib/wsl", options: [{ display: "/dev/null", value: "/dev/null" }, { display: "/dev/dxg", value: "/dev/dxg" }] },
        { name: "WSL_LIB_DIR", label: "WSL Lib Dir", default: "/dev/null", description: "Built-in Capture on Windows Intel or AMD only. Set to /usr/lib/wsl with GPU_DEVICE2=/dev/dxg", options: [{ display: "/dev/null", value: "/dev/null" }, { display: "/usr/lib/wsl", value: "/usr/lib/wsl" }] },
        { name: "NVIDIA_VISIBLE_DEVICES", label: "NVIDIA Visible Devices", default: "#", description: "Built-in Capture only. Set to all alongside DOCKER_RUNTIME=nvidia and NVIDIA_DRIVER_CAPABILITIES=all. Leave as none for no NVIDIA GPU", options: [{ display: "none", value: "#" }, { display: "all", value: "all" }] },
        { name: "NVIDIA_DRIVER_CAPABILITIES", label: "NVIDIA Driver Capabilities", default: "#", description: "Built-in Capture only. Set to all alongside DOCKER_RUNTIME=nvidia and NVIDIA_VISIBLE_DEVICES=all. Leave as none for no NVIDIA GPU", options: [{ display: "none", value: "#" }, { display: "all", value: "all" }] },
        { name: "DATA_VOLUME", label: "Data Volume", default: "fastchannels_data", description: "Existing users: this name has changed along the way, so confirm your data volume's name in Portainer under Volumes. An existing volume is reused; fastchannels_data is created if it doesn't exist (new install). Custom names must already exist", options: [{ display: "fastchannels_db_data", value: "fastchannels_db_data" }, { display: "fastchannels_data", value: "fastchannels_data" }, { display: "Custom (Enter name below)", value: "custom" }] },
        { name: "DATA_VOLUME_CUSTOM", label: "Data Volume Custom", placeholder: "Only used when Data Volume is Custom", description: "Name of your existing data volume, exactly as shown in Portainer under Volumes", optional: true },
        { name: "ADB_VOLUME", label: "ADB Volume", default: "fastchannels_adb", description: "Existing users: this name has changed along the way, so confirm your adb volume's name in Portainer under Volumes. An existing volume is reused; fastchannels_adb is created if it doesn't exist (new install). Custom names must already exist", options: [{ display: "fastchannels_adb_keys", value: "fastchannels_adb_keys" }, { display: "fastchannels_adb", value: "fastchannels_adb" }, { display: "Custom (Enter name below)", value: "custom" }] },
        { name: "ADB_VOLUME_CUSTOM", label: "ADB Volume Custom", placeholder: "Only used when ADB Volume is Custom", description: "Name of your existing adb volume, exactly as shown in Portainer under Volumes", optional: true },
      ],
    },
    {
      id: "frndlytv-for-channels",
      label: "FrndlyTV-for-Channels",
      title: "Create a FrndlyTV-for-Channels Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8183", description: "Use recommended port, or change if already in use" },
        { name: "IP", label: "IP Override", default: "#", description: "For Geo-locating FrndlyTV to a different area. Use # for none" },
        { name: "USERNAME", label: "Username", default: "username@email.com", description: "FrndlyTV username (email you used to sign-up)" },
        { name: "PASSWORD", label: "Password", default: "password", description: "FrndlyTV password" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers starting here. Use # for M3U numbering" },
        {
          name: "FRNDLYTV_PLAN",
          label: "Plan",
          description: "Select based on your FrndlyTV package",
          placeholder: "Select plan...",
          default: "2",
          options: [
            { display: "Basic Plan (one stream)", value: "1" },
            { display: "Classic Plan (two streams)", value: "2" },
            { display: "Premium Plan (four streams)", value: "4" },
          ]
        },
      ],
    },
    {
      id: "fruitdeeplinks",
      label: "FruitDeepLinks",
      title: "Create a FruitDeepLinks Stack in Portainer",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "HOST_PORT", label: "Host Port", default: "6655", description: "Use recommended port, or change if already in use" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "SERVER_URL", label: "Server URL", default: "http://${PORTAINER_HOST}:6655", description: "FruitDeepLinks base URL" },
        { name: "CC_SERVER", label: "cc4c Server", default: "cc4c", description: "Hostname/IP for cc4c integration (or leave as cc4c)" },
        { name: "CC_PORT", label: "cc4c Port", default: "5589", description: "Port for cc4c" },
        { name: "FRUIT_LANES", label: "Lanes", default: "50", description: "Number of virtual channels for FRUIT events" },
        { name: "CHANNELS_DVR_PATH", label: "DVR Path", placeholder: "Optional - for detector feature", description: "Mount DVR path for CDVR detector", optional: true },
        {
          name: "AUTO_REFRESH",
          label: "Auto Refresh",
          description: "Enable automatic refreshing every 24 hours",
          default: "true",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "AUTO_REFRESH_TIME", label: "Refresh Time", default: "2:30", description: "Time of day for automatic refresh" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        { name: "FRUIT_START_CHAN", label: "Start Channel", default: "14001", description: "Starting channel number for CDVR Custom Channels" },
      ],
    },
    {
      id: "fruitadbt",
      label: "FruitDeepLinks ADBTuner Lanes",
      title: "Create Fruit ADBTuner Lanes + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "ADBTUNER_HOST", label: "ADBTuner Host", default: "${PORTAINER_HOST}", description: "Hostname or IP of host running ADBTuner" },
        { name: "ADBTUNER_PORT", label: "ADBTuner Port", default: "5592", description: "Port ADBTuner is available on" },
        { name: "NUMBER_LANES", label: "Number of Lanes", default: "50", description: "Virtual channels to create in ADBTuner. Set to 0 to remove lanes only." },
        { name: "FRUIT_HOST", label: "FruitDeepLinks Host", default: "${PORTAINER_HOST}", description: "Hostname or IP of host running FruitDeepLinks" },
        { name: "FRUIT_PORT", label: "FruitDeepLinks Port", default: "6655", description: "Port FruitDeepLinks is available on" },
        {
          name: "FRUIT_PROVIDER",
          label: "Fruit Provider",
          description: "Android app to use for this set of FruitDeepLinks lanes",
          default: "ESPN~sportscenter~com.espn.gtv~com.espn.score_center",
          options: [
            { display: "Apple F1", value: "Apple F1~apple_f1~com.apple.atve.amazon.appletv~com.apple.atve.androidtv.appletv" },
            { display: "Apple MLB", value: "Apple MLB~apple_mlb~com.apple.atve.amazon.appletv~com.apple.atve.androidtv.appletv" },
            { display: "Apple MLS", value: "Apple MLS~apple_mls~com.apple.atve.amazon.appletv~com.apple.atve.androidtv.appletv" },
            { display: "ESPN", value: "ESPN~sportscenter~com.espn.gtv~com.espn.score_center" },
            { display: "HBO Max", value: "HBO Max~max~com.hbo.hbonow~com.wbd.stream" },
            { display: "MLB.TV", value: "MLB.TV~mlb~com.bamnetworks.mobile.android.gameday.atbat~com.bamnetworks.mobile.android.gameday.atbat" },
            { display: "NBA", value: "NBA~gametime~com.nbaimd.gametime.nba2011.amazon~com.nbaimd.gametime.nba2011" },
            { display: "NFL", value: "NFL~nflctv~com.gotv.nflgamecenter.us.lite~com.gotv.nflgamecenter.us.lite" },
            { display: "Paramount+", value: "Paramount+~pplus~com.cbs.ott~com.cbs.ott" },
            { display: "Peacock", value: "Peacock~peacock_web~com.peacock.peacockfiretv~com.peacocktv.peacockandroid" },
            { display: "Prime Video", value: "Prime Video~aiv~com.amazon.firebat~com.amazon.amazonvideo.livingroom" },
          ]
        },
        {
          name: "CONFIG_NAME",
          label: "ADBTuner Config",
          description: "Choose a standard ADBTuner config, or Custom",
          default: "8ec77d65-30d6-46a3-8045-282571cff8d8",
          options: [
            { display: "Deep Links (default, recommended)", value: "8ec77d65-30d6-46a3-8045-282571cff8d8" },
            { display: "Deep Links - Show Tuning Process", value: "92c0c532-aa12-4d18-abbd-72e4a9cec15c" },
            { display: "Deep Links - Compatibility Mode", value: "bb353259-17e0-4b38-a328-8629fb1ec2ca" },
            { display: "Deep Links - Compatibility Mode - Show Tuning Process", value: "c513c18d-19bd-47f0-9bff-4baba2a8c4cd" },
            { display: "FruitDeepLinks - AppleTV (FireTV and AndroidTV)", value: "8cf23241-09e3-4b79-90fe-576086707462~custom" },
            { display: "FruitDeepLinks - ESPN+ (FireTV and AndroidTV)", value: "51af5028-092f-4ddc-b4ea-d5e5fca58cac~custom" },
            { display: "FruitDeepLinks - HBO Max (FireTV and AndroidTV)", value: "3d0ebcea-2eef-401d-a737-4df27aca5373~custom" },
            { display: "FruitDeepLinks - Paramount+ (FireTV and AndroidTV)", value: "62a01c95-94f8-41b7-b56b-4838859ab42d~custom" },
            { display: "FruitDeepLinks - Peacock (FireTV and AndroidTV)", value: "7a0a4dc6-4f88-42f7-b545-2fbaadc24197~custom" },
            { display: "FruitDeepLinks - Prime Video (FireTV and AndroidTV)", value: "a176643f-b3b6-47fb-8527-47908d089695~custom" },
            { display: "Custom (Paste config into CUSTOM_CONFIG field)", value: "custom" },
          ]
        },
        { name: "CUSTOM_CONFIG", label: "Custom Config", placeholder: "Optional - paste JSON config here", description: "ADBTuner custom config JSON (required if CONFIG_NAME is Custom)", optional: true },
        {
          name: "FRUIT_REMOVE",
          label: "Remove Provider Lanes",
          description: "Remove existing ADBTuner virtual channels with this provider before adding new lanes",
          default: "none",
          options: [
            { display: "Apple F1 (apple_f1)", value: "apple_f1" },
            { display: "Apple MLB (apple_mlb)", value: "apple_mlb" },
            { display: "Apple MLS (apple_mls)", value: "apple_mls" },
            { display: "ESPN (sportscenter)", value: "sportscenter" },
            { display: "HBO Max (max)", value: "max" },
            { display: "MLB.TV (mlb)", value: "mlb" },
            { display: "NBA (gametime)", value: "gametime" },
            { display: "NFL (nflctv)", value: "nflctv" },
            { display: "Paramount+ (pplus)", value: "pplus" },
            { display: "Peacock (peacock_web)", value: "peacock_web" },
            { display: "Prime Video (aiv)", value: "aiv" },
            { display: "none", value: "none" },
          ]
        },
        { name: "ADBT_START_CHAN", label: "ADBTuner Start Chan", default: "#", description: "Override ADBTuner M3U channel numbers starting here. Use # to keep ADBTuner numbering." },
      ],
    },
    {
      id: "filebot",
      label: "FileBot",
      title: "Create a FileBot Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "5800", description: "Use recommended port, or change if already in use" },
        { name: "DARK_MODE", label: "Dark Mode", default: "1", description: "Set to 1 to enable dark mode" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        { name: "DVR_SHARE", label: "DVR Share", default: "/mnt/dvr", description: "Volume name or path to DVR files" },
        { name: "VOL_EXTERNAL", label: "Volume External", default: "#", description: "Set to true if volume managed separately (# for none)" },
        { name: "VOL_NAME", label: "Volume Name", default: "#", description: "Filesystem name for Docker volume (# for none)" },
      ],
    },
    {
      id: "mediainfo",
      label: "MediaInfo",
      title: "Create a MediaInfo Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "5801", description: "Use recommended port, or change if already in use" },
        { name: "DARK_MODE", label: "Dark Mode", default: "1", description: "Set to 1 to enable dark mode" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        { name: "DVR_SHARE", label: "DVR Share", default: "/mnt/dvr", description: "Volume name or path to DVR files" },
        { name: "VOL_EXTERNAL", label: "Volume External", default: "#", description: "Set to true if volume managed separately (# for none)" },
        { name: "VOL_NAME", label: "Volume Name", default: "#", description: "Filesystem name for Docker volume (# for none)" },
      ],
    },
    {
      id: "mlbserver",
      label: "mlbserver",
      title: "Create an mlbserver Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "9999", description: "Use recommended port, or change if already in use" },
        { name: "TIMEZONE", label: "Timezone", default: "${TZ}", description: "In Linux Continent/City format" },
        { name: "DATA_DIRECTORY", label: "Data Directory", default: "/mlbserver/data_directory", description: "Path for mlbserver data inside container" },
        { name: "ACCOUNT_USERNAME", label: "Username", default: "username@email.com", description: "Your MLB.tv username" },
        { name: "ACCOUNT_PASSWORD", label: "Password", default: "password", description: "Your MLB.tv password" },
        { name: "FAV_TEAMS", label: "Favorite Teams", default: "0", description: "Comma-separated list (ATL,AZ,BAL,BOS,etc) or 0 for none" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
      ],
    },
    {
      id: "nativeadbt",
      label: "Native ADBTuner Channels",
      title: "Create Native ADBTuner Channels + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "ADBTUNER_HOST", label: "ADBTuner Host", default: "${PORTAINER_HOST}", description: "Hostname or IP of host running ADBTuner" },
        { name: "ADBTUNER_PORT", label: "ADBTuner Port", default: "5592", description: "Port number ADBTuner is available on" },
        {
          name: "NATIVE_PROVIDER",
          label: "Native Provider",
          description: "The native ADBTuner provider to create channels for. Choose ALL to process every provider. Use \"Remove Only\" combined with a NATIVE_REMOVE selection to delete channels only.",
          default: "app_nbc",
          options: [
            { display: "NBC", value: "app_nbc" },
            { display: "CBS", value: "app_cbs" },
            { display: "FOX One", value: "app_foxone" },
            { display: "PBS", value: "app_pbs" },
            { display: "PBS Kids", value: "app_pbskids" },
            { display: "ESPN", value: "app_espn" },
            { display: "NFL", value: "app_nfl" },
            { display: "HGTV", value: "app_hgtv" },
            { display: "CNN", value: "app_cnn" },
            { display: "TBS", value: "app_tbs" },
            { display: "TNT", value: "app_tnt" },
            { display: "truTV", value: "app_trutv" },
            { display: "A&E", value: "app_ae" },
            { display: "History", value: "app_history" },
            { display: "FYI", value: "app_fyi" },
            { display: "Lifetime", value: "app_lifetime" },
            { display: "AMC", value: "app_amc" },
            { display: "CNBC", value: "app_cnbc" },
            { display: "MSNBC", value: "app_msnow" },
            { display: "Disney+", value: "app_disneyplus" },
            { display: "HBO Max", value: "app_hbomax" },
            { display: "ALL", value: "ALL" },
            { display: "Remove Only", value: "remove_only" },
          ]
        },
        {
          name: "NATIVE_REMOVE",
          label: "Remove Existing",
          description: "Remove any existing native ADBTuner channels with this provider name before adding new channels. ALL removes each provider being processed. Use 'none' to skip removal.",
          default: "none",
          options: [
            { display: "NBC", value: "app_nbc" },
            { display: "CBS", value: "app_cbs" },
            { display: "FOX One", value: "app_foxone" },
            { display: "PBS", value: "app_pbs" },
            { display: "PBS Kids", value: "app_pbskids" },
            { display: "ESPN", value: "app_espn" },
            { display: "NFL", value: "app_nfl" },
            { display: "HGTV", value: "app_hgtv" },
            { display: "CNN", value: "app_cnn" },
            { display: "TBS", value: "app_tbs" },
            { display: "TNT", value: "app_tnt" },
            { display: "truTV", value: "app_trutv" },
            { display: "A&E", value: "app_ae" },
            { display: "History", value: "app_history" },
            { display: "FYI", value: "app_fyi" },
            { display: "Lifetime", value: "app_lifetime" },
            { display: "AMC", value: "app_amc" },
            { display: "CNBC", value: "app_cnbc" },
            { display: "MSNBC", value: "app_msnow" },
            { display: "Disney+", value: "app_disneyplus" },
            { display: "HBO Max", value: "app_hbomax" },
            { display: "ALL", value: "ALL" },
            { display: "none", value: "none" },
          ]
        },
        { name: "ADBT_START_CHAN", label: "ADBTuner Start Chan", default: "#", description: "Override ADBTuner M3U channel numbers starting here. Use # to keep ADBTuner numbering." },
      ],
    },
    {
      id: "organizr",
      label: "Organizr",
      title: "Create an Organizr Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "80", description: "Use recommended port, or change if already in use" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
      ],
    },
    {
      id: "pinchflat",
      label: "Pinchflat",
      title: "Create a Pinchflat Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8945", description: "Use recommended port, or change if already in use" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
        { name: "VIDEOS_SHARE", label: "Videos Share", default: "/mnt/videos", description: "Volume name or path for video files" },
      ],
    },
    {
      id: "plex-for-channels",
      label: "Plex-for-Channels",
      title: "Create a Plex-for-Channels Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "7779", description: "Use recommended port, or change if already in use" },
        { name: "PORT", label: "Internal Port", default: "7777", description: "Port the container uses internally" },
        { name: "REGIONS", label: "Regions", default: "local", description: "M3U options (local,nyc,clt,dfw,la,sea,ca,uk,nz,au,mx,es)" },
        {
          name: "MJH_COMPATIBILITY",
          label: "MJH Compatibility",
          description: "Compatibility with legacy Matt Huisman Plex playlist",
          default: "false",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
      ],
    },
    {
      id: "pluto-for-channels",
      label: "Pluto-for-Channels",
      title: "Create a Pluto-for-Channels Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "main", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "7780", description: "Use recommended port, or change if already in use" },
        { name: "PLUTO_USERNAME", label: "Pluto Username", default: "username@email.com", description: "Your Pluto TV username. Do not use quotes." },
        { name: "PLUTO_PASSWORD", label: "Pluto Password", default: "password", description: "Your Pluto TV password. Do not use quotes." },
        { name: "PLUTO_CODE", label: "Country Code", default: "local", description: "Country streams to host (local,us_west,us_east,ca,uk) - comma separated" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers starting here. Use # for M3U numbering" },
      ],
    },
    {
      id: "prismcast",
      label: "PrismCast",
      title: "Create a PrismCast Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "HOST_PORT", label: "Host Port", default: "5589", description: "Use recommended port, or change if already in use" },
        { name: "HOST_VNC_PORT", label: "VNC Port", default: "5900", description: "Use recommended port, or change if already in use" },
        { name: "HOST_NOVNC_PORT", label: "noVNC Port", default: "6080", description: "Use recommended port, or change if already in use" },
        { name: "HOST_HDHR_PORT", label: "HDHR Port", default: "5004", description: "Use recommended port, or change if already in use" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        {
          name: "DEVICES",
          label: "Devices",
          description: "If your Docker host supports Intel Quick Sync for transcoding, set to /dev/dri, otherwise leave as none",
          default: "#",
          options: [
            { display: "/dev/dri", value: "true" },
            { display: "none", value: "#" },
          ]
        },
        {
          name: "LIBVA_DRIVER_NAME",
          label: "LIBVA Driver",
          description: "If DEVICES is set to /dev/dri, leave as iHD or set to i965 (for pre-Gen 9/Skylake)",
          default: "iHD",
          options: [
            { display: "iHD", value: "iHD" },
            { display: "i965", value: "i965" },
          ]
        },
      ],
    },
    {
      id: "roku-ecp-tuner",
      label: "Roku-Channels-Bridge",
      title: "Create a Roku-Channels-Bridge Stack in Portainer",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "5006", description: "Use recommended port, or change if already in use" },
        {
          name: "ENCODING_MODE",
          label: "Encoding Mode",
          description: "Set a global, default stream handling mode",
          default: "proxy",
          options: [
            { display: "proxy", value: "proxy" },
            { display: "remux", value: "remux" },
            { display: "reencode", value: "reencode" },
          ]
        },
        { name: "AUDIO_BITRATE", label: "Audio Bitrate", default: "192k", description: "Set audio quality for reencode mode" },
        {
          name: "AUDIO_CHANNELS",
          label: "Audio Channels",
          description: "Set the number of audio channels",
          default: "5.1",
          options: [
            { display: "5.1", value: "5.1" },
            { display: "7.1", value: "7.1" },
          ]
        },
        {
          name: "ENABLE_DEBUG_LOGGING",
          label: "Debug Logging",
          description: "Set to true for detailed logs",
          default: "false",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
        { name: "HOST_VOLUME", label: "Host Volume", default: "roku-channels-bridge", description: "Filename for Docker volume" },
        {
          name: "DEVICES",
          label: "Devices",
          description: "If your Docker host supports Intel Quick Sync for transcoding",
          default: "#",
          options: [
            { display: "/dev/dri", value: "true" },
            { display: "none", value: "#" },
          ]
        },
      ],
    },
    {
      id: "samsung-tvplus-for-channels",
      label: "Samsung-TVPlus-for-Channels",
      title: "Create a Samsung-TVPlus-for-Channels Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8182", description: "Use recommended port, or change if already in use" },
        { name: "REGIONS", label: "Regions", default: "us", description: "List desired region streams (us|kr|it|in|gb|fr|es|de|ch|ca|at) or all" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
      ],
    },
    {
      id: "stream-link-manager-for-channels",
      label: "Stream-Link-Manager-for-Channels",
      title: "Create a Stream Link Manager Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "SLM_PORT", label: "SLM Port", default: "5000", description: "Use recommended port, or change if already in use" },
        { name: "TIMEZONE", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "SLM_HOST_FOLDER", label: "SLM Host Folder", default: "slm_files", description: "Volume name or path for SLM program files" },
        { name: "CHANNELS_FOLDER", label: "Channels Folder", default: "/mnt/dvr", description: "Volume name or path to DVR files" },
      ],
    },
    {
      id: "threadfin",
      label: "Threadfin",
      title: "Create a Threadfin Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "34400", description: "Use recommended port, or change if already in use" },
        { name: "PUID", label: "PUID", default: "1001", description: "User ID for permissions" },
        { name: "PGID", label: "PGID", default: "1001", description: "Group ID for permissions" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone (Continent/City format)" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
      ],
    },
    {
      id: "tubearchivist",
      label: "TubeArchivist",
      title: "Create a TubeArchivist Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8010", description: "Use recommended port, or change if already in use" },
        { name: "ES_PORT", label: "ElasticSearch Port", default: "9200", description: "Port for ElasticSearch" },
        { name: "REDIS_PORT", label: "Redis Port", default: "6379", description: "Port for Redis" },
        { name: "TA_HOST", label: "TA Host", default: "${PORTAINER_HOST}", description: "TubeArchivist hostname for WebUI access" },
        { name: "TA_USERNAME", label: "TA Username", default: "tubearchivist", description: "TubeArchivist login username" },
        { name: "TA_PASSWORD", label: "TA Password", default: "ChannelsDVR", description: "TubeArchivist login password" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone (Continent/City format)" },
        { name: "HOST_DIR", label: "Host Dir", default: "/mnt/dvr", description: "Parent directory for downloaded videos" },
      ],
    },
    {
      id: "tubi-for-channels",
      label: "Tubi-for-Channels",
      title: "Create a Tubi-for-Channels Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "7778", description: "Use recommended port, or change if already in use" },
        { name: "TUBI_PORT", label: "Tubi Port", default: "7777", description: "Change the port this container uses internally" },
        { name: "TUBI_USER", label: "Tubi Username", default: "none", description: "Optional. Tubi username (leave as none for blank)" },
        { name: "TUBI_PASS", label: "Tubi Password", default: "none", description: "Optional. Tubi password (leave as none for blank)" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
      ],
    },
    {
      id: "tv-logo-manager",
      label: "TV-Logo-Manager",
      title: "Create a TV-Logo-Manager Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8084", description: "Use recommended port, or change if already in use" },
        { name: "CLOUD_NAME", label: "Cloud Name", placeholder: "Enter Cloudinary Cloud name", description: "Cloudinary Cloud name" },
        { name: "API_KEY", label: "API Key", placeholder: "Enter Cloudinary API key", description: "Cloudinary Cloud API key" },
        { name: "API_SECRET", label: "API Secret", placeholder: "Enter Cloudinary API secret", description: "Cloudinary Cloud API secret" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format (Continent/City)" },
        { name: "HOST_DIR", label: "Host Dir", default: "/data", description: "Parent directory for persistent data" },
      ],
    },
    {
      id: "vlc-bridge-fubo",
      label: "VLC-Bridge-Fubo",
      title: "Create a VLC-Bridge-Fubo Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "7777", description: "Use recommended port, or change if already in use" },
        { name: "FUBO_USER", label: "Fubo Username", default: "username@email.com", description: "Fubo username (email you used to sign-up)" },
        { name: "FUBO_PASS", label: "Fubo Password", default: "password", description: "Fubo password" },
        { name: "HOST_VOLUME", label: "Host Volume", default: "vlc-bridge-fubo_config", description: "Filename for Docker volume" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
      ],
    },
    {
      id: "vlc-bridge-pbs",
      label: "VLC-Bridge-PBS",
      title: "Create a VLC-Bridge-PBS Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "7777", description: "Use recommended port, or change if already in use" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
      ],
    },
    {
      id: "watchtower",
      label: "Watchtower",
      title: "Create a Watchtower Stack in Portainer",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        {
          name: "WT_RUN_ONCE",
          label: "Run Once",
          description: "Set to true for on-demand only (recommended)",
          default: "true",
          options: [
            { display: "true", value: "true" },
            { display: "false", value: "false" },
          ]
        },
      ],
    },
    {
      id: "ws4kp",
      label: "WeatherStar 4000+",
      title: "Create a WeatherStar 4000+ Stack in Portainer + CDVR Custom Channels",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "HOST_PORT", label: "Host Port", default: "8080", description: "Use recommended port, or change if already in use" },
        { name: "TZ", label: "Timezone", default: "${TZ}", description: "Your local timezone in Linux tz format" },
        { name: "CDVR_START_CHAN", label: "Start Channel", default: "#", description: "Override M3U channel numbers. Use # for default" },
        { name: "CC4C_HOST_PORT", label: "cc4c Host:Port", default: "cc4c:5589", description: "IP/Hostname and port of cc4c installation" },
      ],
    },
    {
      id: "ws-scrcpy",
      label: "ws-scrcpy",
      title: "Create a ws-scrcpy Stack in Portainer for ADBTuner",
      arguments: [
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "DOMAIN", label: "Domain", default: "localdomain", description: "Your LAN's domain (usually local or localdomain)" },
        { name: "HOST_PORT", label: "Host Port", default: "8000", description: "Use recommended port, or change if already in use" },
        { name: "PORTAINER_HOST", label: "Portainer Host", default: "${PORTAINER_HOST}", description: "Hostname or IP of the Docker host running Portainer" },
      ],
    },
    {
      id: "youtub3r",
      label: "Youtub3r",
      title: "Create a Youtub3r Stack in Portainer",
      arguments: [
        getDvrArgument(),
        { name: "TAG", label: "Tag", default: "latest", description: "The version of the container you'd like to run" },
        { name: "WAIT_IN_SECONDS", label: "Wait Seconds", default: "60", description: "Seconds between scans" },
        { name: "YOUTUBE_SHARE", label: "YouTube Share", default: "/mnt/videos", description: "Parent directory for YouTube videos" },
      ],
    },
    // Delete action at the bottom
    {
      id: "one-click-delete",
      label: "Delete a Project",
      title: "Delete a Project One-Click Channels DVR Extension",
      arguments: [
        getDvrArgument(),
        {
          name: "project",
          label: "Project",
          description: "Select the project you'd like to delete",
          placeholder: "Select project...",
          options: [
            { display: "ADBTuner", value: "adbtuner+adbtuner" },
            { display: "ah4c (AndroidHDMI-for-Channels)", value: "ah4c+ah4c:latest" },
            { display: "Channels-App-Remote", value: "channels-app-remote+channels-app-remote:latest" },
            { display: "Channels-App-Remote-Plus", value: "channels-app-remote-plus+channels-remote-plus:latest" },
            { display: "Channels-Collection-Manager", value: "channels-collection-manager+channels-dvr-collection-manager:latest" },
            { display: "Channels-Manager", value: "channels-manager+channels-manager:latest" },
            { display: "ChannelWatch", value: "channelwatch+channelwatch:latest" },
            { display: "cc4c (ChromeCapture-for-Channels)", value: "cc4c+cc4c:latest+cc4c" },
            { display: "EPlusTV", value: "eplustv+eplustv:latest+EPlusTV+EPlusTV-Linear" },
            { display: "ESPN4cc4c", value: "espn4cc4c+espn4cc4c:latest+ESPN4cc4c+ESPN4ch4c" },
            { display: "FastChannels", value: "fastchannels+fastchannels:latest" },
            { display: "FileBot", value: "filebot+filebot:latest" },
            { display: "FrndlyTV-for-Channels", value: "frndlytv-for-channels+frndlytv-for-channels:latest+FrndlyTV+FrndlyTV-NoEPG" },
            { display: "MediaInfo", value: "mediainfo+mediainfo:latest" },
            { display: "MLB.tv-for-Channels", value: "mlb.tv-for-channels+channels-baseball:latest+MLB.tv" },
            { display: "mlbserver", value: "mlbserver+mlbserver:latest+mlbserver" },
            { display: "Multi4Channels", value: "multi4channels+multi4channels:v22+multi4channels" },
            { display: "Multichannel View", value: "multichannelview+multichannelview:latest+multichannelview" },
            { display: "Organizr", value: "organizr+organizr:latest" },
            { display: "Pinchflat", value: "pinchflat+pinchflat:latest" },
            { display: "Plex-for-Channels", value: "plex-for-channels+plex-for-channels:latest+PlexTV+PlexTV-NoEPG" },
            { display: "Pluto-for-Channels (jonmaddox)", value: "pluto+jonmaddox/pluto-for-channels:latest" },
            { display: "Pluto-for-Channels (kineticman)", value: "pluto-for-channels+kineticman/pluto-for-channels:main+PlutoTV" },
            { display: "Pluto-for-Channels (joagomez)", value: "pluto-for-channels+jgomez177/pluto-for-channels:latest+PlutoTV" },
            { display: "Pluto-for-Channels2 (bobby_vaughn)", value: "pluto-for-channels2+rcvaughn2/pluto-for-channels:main+PlutoTV2" },
            { display: "PrismCast", value: "prismcast+prismcast:latest+PrismCast" },
            { display: "Roku-Channels-Bridge", value: "roku-channels-bridge+rcvaughn2/roku-ecp-tuner:latest" },
            { display: "SamsungTVPlus-for-Channels", value: "samsung-tvplus-for-channels+samsung-tvplus-for-channels:latest+SamsungTVPlus" },
            { display: "Stirr-for-Channels", value: "stirr-for-channels+stirr-for-channels:latest+StirrTV" },
            { display: "Stream-Link-Manager-for-Channels", value: "slm+stream-link-manager-for-channels:latest" },
            { display: "Tailscale", value: "tailscale+tailscale:latest" },
            { display: "Threadfin", value: "threadfin+threadfin:latest" },
            { display: "TubeArchivist", value: "tubearchivist+tubearchivist:latest" },
            { display: "Tubi-for-Channels", value: "tubi-for-channels+tubi-for-channels:latest+TubiTV+TubiTV-NoEPG" },
            { display: "TV-Logo-Manager", value: "tv-logo-manager+tv-logo-manager:latest" },
            { display: "VLC-Bridge-PBS", value: "vlc-bridge-pbs+vlc-bridge-pbs:latest+PBS" },
            { display: "VLC-Bridge-Fubo", value: "vlc-bridge-fubo+vlc-bridge-fubo:latest+FuboTV" },
            { display: "VLC-Bridge-UK", value: "vlc-bridge-uk+vlc-bridge-uk:latest" },
            { display: "Watchtower", value: "watchtower+watchtower:latest" },
            { display: "WeatherStar 4000+", value: "weatherstar4k+ghcr.io/netbymatt/ws4kp:latest+WeatherStar4K" },
            { display: "ws-scrcpy", value: "ws-scrcpy+bnhf/ws-scrcpy:latest" },
            { display: "Youtub3r", value: "youtub3r+youtub3r:latest" },
          ]
        },
      ],
    },
  ];

  // ============================================================
  // INTERNAL CONSTANTS (no need to edit below)
  // ============================================================

  // OliveTin dropdown IDs
  const NAV_ITEM_ID = "tm-olivetin-nav-item";
  const TOGGLE_ID = "tm-olivetin-nav-dropdown";
  const MENU_ID = "tm-olivetin-dropdown-menu";

  // One-Click dropdown IDs
  const ONECLICK_NAV_ITEM_ID = "tm-oneclick-nav-item";
  const ONECLICK_TOGGLE_ID = "tm-oneclick-nav-dropdown";
  const ONECLICK_MENU_ID = "tm-oneclick-dropdown-menu";

  // ============================================================
  // HTTP HELPER
  // ============================================================

  function gmPostJson(url, bodyObj) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: "POST",
        url,
        headers: { "Content-Type": "application/json" },
        data: JSON.stringify(bodyObj),
        onload: (resp) => {
          if (resp.status >= 200 && resp.status < 300) resolve(resp.responseText);
          else reject(new Error(`HTTP ${resp.status}: ${resp.responseText}`));
        },
        onerror: () => reject(new Error("Network error")),
      });
    });
  }

  // Fetch the list of green icon action IDs from OliveTin
  async function fetchGreenIcons() {
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: `${OLIVETIN_BASE}/api/StartActionByGetAndWait/listgreenicons`,
        timeout: 5000,
        onload: (resp) => {
          if (resp.status >= 200 && resp.status < 300) {
            try {
              const obj = JSON.parse(resp.responseText);
              const output = obj?.logEntry?.output ?? "";
              // Parse linefeed-separated list of action IDs
              const greenIds = output.trim().split(/\r?\n/).filter(s => s.length > 0);
              resolve(greenIds);
            } catch {
              resolve([]);
            }
          } else {
            resolve([]);
          }
        },
        onerror: () => resolve([]),
        ontimeout: () => resolve([]),
      });
    });
  }

  // Update dropdown menu items with green indicators
  function updateMenuGreenIndicators(menu, greenIds) {
    const greenSet = new Set(greenIds);
    menu.querySelectorAll(".dropdown-item[data-action-id]").forEach(item => {
      const actionId = item.dataset.actionId;
      const isGreen = greenSet.has(actionId);
      // Update or add the indicator span
      let indicator = item.querySelector(".tm-action-indicator");
      if (!indicator) {
        indicator = document.createElement("span");
        indicator.className = "tm-action-indicator";
        indicator.style.marginRight = "6px";
        item.prepend(indicator);
      }
      if (isGreen) {
        indicator.style.color = "#4CAF50";
        indicator.textContent = "●";
      } else {
        indicator.style.color = "";
        indicator.textContent = "";
      }
    });
  }

  // Fetch the list of running container IDs from OliveTin
  async function fetchRunningContainers() {
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: `${OLIVETIN_BASE}/api/StartActionByGetAndWait/listrunningcontainers`,
        timeout: 5000,
        onload: (resp) => {
          if (resp.status >= 200 && resp.status < 300) {
            try {
              const obj = JSON.parse(resp.responseText);
              const output = obj?.logEntry?.output ?? "";
              // Parse space-separated list of container IDs
              const containerIds = output.trim().split(/\s+/).filter(s => s.length > 0);
              resolve(containerIds);
            } catch {
              resolve([]);
            }
          } else {
            resolve([]);
          }
        },
        onerror: () => resolve([]),
        ontimeout: () => resolve([]),
      });
    });
  }

  // ============================================================
  // XTERM ASSETS
  // ============================================================

  let xtermAssetsLoaded = false;

  function ensureXtermAssets() {
    if (xtermAssetsLoaded) return;
    const css = GM_getResourceText("XTERM_CSS");
    GM_addStyle(css);
    if (typeof Terminal !== "function" && typeof window.Terminal !== "function") {
      throw new Error("xterm Terminal is missing (check @require lines).");
    }
    xtermAssetsLoaded = true;
  }

  function getTerminalCtor() {
    return typeof Terminal === "function" ? Terminal : window.Terminal;
  }

  function getFitAddonCtor() {
    if (typeof FitAddon === "function") return FitAddon;
    if (window.FitAddon?.FitAddon) return window.FitAddon.FitAddon;
    if (typeof window.FitAddon === "function") return window.FitAddon;
    return null;
  }

  // ============================================================
  // MODAL UI
  // Uses the Channels DVR WebUI theme variables (--popover, --border,
  // --primary, --radius, ...) so the modal follows light/dark mode, the
  // named themes and the accent color. The var() fallbacks reproduce the
  // original light look on older DVR builds that don't define them.
  // ============================================================

  const MODAL_STYLE_ID = "tm-olivetin-modal-style";
  const MODAL_ROOT_ID = "tm-olivetin-modal-root";

  // True when the page defines the new WebUI's theme variables
  function hasThemeVars() {
    return getComputedStyle(document.documentElement).getPropertyValue("--popover").trim() !== "";
  }

  // Resolve a CSS color expression (e.g. "var(--background)") to #rrggbb.
  // xterm needs plain hex/rgb; the theme uses oklch(), so render it to a
  // 1px canvas to get sRGB values.
  function resolveCssColor(expr, fallback) {
    try {
      const probe = document.createElement("span");
      probe.style.display = "none";
      probe.style.color = expr;
      document.body.appendChild(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = computed;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      if (!a) return fallback;
      return "#" + [r, g, b].map(x => x.toString(16).padStart(2, "0")).join("");
    } catch {
      return fallback;
    }
  }

  function isLightColor(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5;
  }

  // xterm theme matched to the page: terminal uses the page background and
  // text color; light themes get a darker ANSI palette so colored output
  // stays readable.
  function getTerminalTheme() {
    if (!hasThemeVars()) {
      return { background: "#1e1e1e", foreground: "#d4d4d4" };
    }
    const background = resolveCssColor("var(--background)", "#1e1e1e");
    const foreground = resolveCssColor("var(--foreground)", "#d4d4d4");
    const theme = { background, foreground, cursor: foreground, cursorAccent: background };
    if (isLightColor(background)) {
      Object.assign(theme, {
        black: "#1f2328", red: "#cf222e", green: "#116329", yellow: "#7d4e00",
        blue: "#0550ae", magenta: "#8250df", cyan: "#1b7c83", white: "#6e7781",
        brightBlack: "#57606a", brightRed: "#a40e26", brightGreen: "#1a7f37", brightYellow: "#633c01",
        brightBlue: "#218bff", brightMagenta: "#a475f9", brightCyan: "#3192aa", brightWhite: "#8c959f",
        selectionBackground: "#0550ae33",
      });
    } else {
      theme.selectionBackground = "#ffffff33";
    }
    return theme;
  }

  const ICON_X = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
  const ICON_CHEVRON_DOWN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

  function injectModalStylesOnce() {
    if (document.getElementById(MODAL_STYLE_ID)) return;

    const R = `#${MODAL_ROOT_ID}`;
    const css = `
      ${R} {
        --tm-bg: var(--popover, #fff);
        --tm-fg: var(--popover-foreground, #333);
        --tm-muted: var(--muted, #f8f9fa);
        --tm-muted-fg: var(--muted-foreground, #888);
        --tm-border: var(--border, #e5e5e5);
        --tm-input: var(--input, #ccc);
        --tm-ring: var(--ring, #4a90d9);
        --tm-primary: var(--primary, #4CAF50);
        --tm-primary-fg: var(--primary-foreground, #fff);
        --tm-destructive: var(--destructive, #e53935);
        --tm-radius: var(--radius, 6px);

        position: fixed !important;
        inset: 0 !important;
        z-index: 999999 !important;
        display: flex !important;
        align-items: flex-start;
        justify-content: center;
        padding: 2rem 1rem;
        font-family: inherit;
      }

      ${R}, ${R} * { box-sizing: border-box; }

      ${R} .tm-backdrop {
        position: absolute !important;
        inset: 0 !important;
        background: rgba(0, 0, 0, 0.5);
        animation: tm-modal-fade 0.1s ease-out;
      }
      ${R}.tm-themed .tm-backdrop {
        background: rgba(0, 0, 0, 0.1);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
      }

      ${R} .tm-dialog {
        position: relative !important;
        z-index: 1;
        width: min(880px, 100%);
        max-height: calc(100vh - 4rem);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: var(--tm-bg);
        color: var(--tm-fg);
        border-radius: calc(var(--tm-radius) + 4px);
        box-shadow: 0 0 0 1px color-mix(in oklab, var(--tm-fg) 10%, transparent),
                    0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
        font-size: 14px;
        line-height: 20px;
        animation: tm-modal-zoom 0.1s ease-out;
      }

      @keyframes tm-modal-fade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes tm-modal-zoom { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }

      ${R} .tm-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 24px 56px 16px 24px;
      }

      ${R} .tm-header-icon {
        width: 40px;
        height: 40px;
        padding: 6px;
        border-radius: var(--tm-radius);
        background: var(--tm-muted);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
      }
      ${R} .tm-header-icon img { width: 100%; height: 100%; object-fit: contain; }

      ${R} .tm-header-text { flex: 1; min-width: 0; }

      ${R} .tm-title {
        margin: 0 0 4px;
        font-size: 16px;
        line-height: 1.2;
        font-weight: 500;
        color: var(--tm-fg);
      }

      ${R} .tm-subtitle {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--tm-muted-fg);
      }

      ${R} .tm-close {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 28px;
        height: 28px;
        padding: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid transparent;
        border-radius: calc(var(--tm-radius) - 2px);
        background: transparent;
        color: var(--tm-muted-fg);
        cursor: pointer;
        transition: background-color 0.15s, color 0.15s;
      }
      ${R} .tm-close svg { width: 16px; height: 16px; }
      ${R} .tm-close:hover { background: var(--tm-muted); color: var(--tm-fg); }
      ${R} .tm-close:focus-visible {
        outline: none;
        border-color: var(--tm-ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--tm-ring) 50%, transparent);
      }

      ${R} .tm-body {
        padding: 4px 24px 24px;
        overflow-y: auto;
      }

      ${R} .tm-field { margin-bottom: 16px; }

      ${R} .tm-label-row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 12px;
        margin-bottom: 8px;
      }

      ${R} .tm-label {
        font-size: 14px;
        font-weight: 500;
        color: var(--tm-fg);
      }

      ${R} .tm-description {
        font-size: 12px;
        line-height: 16px;
        color: var(--tm-muted-fg);
        text-align: right;
      }

      ${R} .tm-input,
      ${R} .tm-select {
        width: 100%;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid var(--tm-input);
        border-radius: var(--tm-radius);
        background: transparent;
        color: var(--tm-fg);
        font: inherit;
        font-size: 14px;
        outline: none;
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      .dark ${R} .tm-input,
      .dark ${R} .tm-select { background: color-mix(in oklab, var(--tm-input) 30%, transparent); }
      ${R} .tm-input::placeholder { color: var(--tm-muted-fg); }
      ${R} .tm-input:focus,
      ${R} .tm-select:focus {
        border-color: var(--tm-ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--tm-ring) 50%, transparent);
      }
      ${R} .tm-input.tm-invalid,
      ${R} .tm-select.tm-invalid {
        border-color: var(--tm-destructive);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--tm-destructive) 20%, transparent);
      }
      ${R} .tm-input:disabled,
      ${R} .tm-select:disabled { opacity: 0.5; cursor: not-allowed; }

      ${R} .tm-select-wrap { position: relative; }
      ${R} .tm-select {
        appearance: none;
        -webkit-appearance: none;
        padding-right: 32px;
        cursor: pointer;
      }
      ${R} .tm-select option { background: var(--tm-bg); color: var(--tm-fg); }
      ${R} .tm-select-wrap svg {
        position: absolute;
        top: 50%;
        right: 10px;
        width: 16px;
        height: 16px;
        transform: translateY(-50%);
        color: var(--tm-muted-fg);
        pointer-events: none;
      }

      ${R} .tm-term-wrap {
        display: none;
        margin-top: 8px;
        border: 1px solid var(--tm-border);
        border-radius: var(--tm-radius);
        overflow: hidden;
      }

      ${R} .tm-term-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 6px 12px;
        background: color-mix(in oklab, var(--tm-muted) 50%, transparent);
        border-bottom: 1px solid var(--tm-border);
        color: var(--tm-muted-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }

      ${R} .tm-term-status[data-state="done"] { color: #22c55e; }
      ${R} .tm-term-status[data-state="error"] { color: var(--tm-destructive); }

      ${R} .tm-term {
        height: 280px;
        padding: 8px;
      }

      ${R} .tm-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 16px 24px;
        background: color-mix(in oklab, var(--tm-muted) 50%, transparent);
        border-top: 1px solid var(--tm-border);
      }

      ${R} .tm-footer-left,
      ${R} .tm-footer-right { display: flex; gap: 8px; }

      ${R} .tm-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 32px;
        padding: 0 12px;
        border: 1px solid transparent;
        border-radius: var(--tm-radius);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color 0.15s, color 0.15s, border-color 0.15s;
      }
      ${R} .tm-btn:focus-visible {
        outline: none;
        border-color: var(--tm-ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--tm-ring) 50%, transparent);
      }

      ${R} .tm-btn-cancel {
        background: var(--tm-bg);
        color: var(--tm-fg);
        border-color: var(--tm-border);
      }
      .dark ${R} .tm-btn-cancel {
        background: color-mix(in oklab, var(--tm-input) 30%, transparent);
        border-color: var(--tm-input);
      }
      ${R} .tm-btn-cancel:hover { background: var(--tm-muted); }

      ${R} .tm-btn-run {
        background: var(--tm-primary);
        color: var(--tm-primary-fg);
      }
      ${R} .tm-btn-run:hover { background: color-mix(in oklab, var(--tm-primary) 80%, transparent); }

      ${R} .tm-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `;

    const style = document.createElement("style");
    style.id = MODAL_STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function closeModal() {
    document.getElementById(MODAL_ROOT_ID)?.remove();
  }

  function buildModal(action) {
    injectModalStylesOnce();
    closeModal();

    // Build input fields HTML for visible arguments only
    const visibleArgs = action.arguments.filter(arg => !arg.hidden);
    const fieldsHtml = visibleArgs.map(arg => {
      const labelHtml = `
        <div class="tm-label-row">
          <span class="tm-label">${arg.label || arg.name}</span>
          ${arg.description ? `<span class="tm-description">${arg.description}</span>` : ''}
        </div>
      `;

      // Check if this is a dropdown field (has options array)
      if (arg.options && Array.isArray(arg.options)) {
        const optionsHtml = arg.options.map(opt => {
          // Options can be { display: "Show This", value: "send_this" } or just a string
          const display = typeof opt === 'object' ? opt.display : opt;
          const value = typeof opt === 'object' ? opt.value : opt;
          return `<option value="${value}" ${value === arg.default ? 'selected' : ''}>${display}</option>`;
        }).join('');

        return `
          <div class="tm-field">
            ${labelHtml}
            <div class="tm-select-wrap">
              <select class="tm-select" data-arg="${arg.name}" ${arg.optional ? '' : 'required'}>
                ${arg.placeholder ? `<option value="" disabled selected>${arg.placeholder}</option>` : ''}
                ${optionsHtml}
              </select>
              ${ICON_CHEVRON_DOWN}
            </div>
          </div>
        `;
      }

      // Regular text input - use default as value if provided, otherwise placeholder as hint
      return `
        <div class="tm-field">
          ${labelHtml}
          <input
            class="tm-input"
            type="text"
            data-arg="${arg.name}"
            value="${arg.default || ''}"
            placeholder="${arg.placeholder || ''}"
            ${arg.optional ? '' : 'required'}
          />
        </div>
      `;
    }).join('');

    const root = document.createElement("div");
    root.id = MODAL_ROOT_ID;
    if (hasThemeVars()) root.classList.add("tm-themed");
    root.innerHTML = `
      <div class="tm-backdrop"></div>
      <div class="tm-dialog" role="dialog" aria-modal="true" aria-labelledby="tm-olivetin-modal-title">
        <button class="tm-close" title="Close" aria-label="Close">${ICON_X}</button>

        <div class="tm-header">
          <div class="tm-header-icon">
            <img src="https://raw.githubusercontent.com/OliveTin/OliveTin/main/frontend/OliveTinLogo.png" alt="OliveTin" />
          </div>
          <div class="tm-header-text">
            <h2 class="tm-title" id="tm-olivetin-modal-title">${action.title}</h2>
            <p class="tm-subtitle">OliveTin Action</p>
          </div>
        </div>

        <div class="tm-body">
          ${fieldsHtml}

          <div class="tm-term-wrap">
            <div class="tm-term-head">
              <span>Output</span>
              <span class="tm-term-status"></span>
            </div>
            <div class="tm-term"></div>
          </div>
        </div>

        <div class="tm-footer">
          <div class="tm-footer-left"></div>
          <div class="tm-footer-right">
            <button class="tm-btn tm-btn-cancel">Cancel</button>
            <button class="tm-btn tm-btn-run">Run</button>
          </div>
        </div>
      </div>
    `;

    // Append to body, ensuring it's at the end (highest stacking)
    document.body.appendChild(root);

    // Force the modal to be visible (workaround for some browser quirks)
    root.style.display = "flex";

    // Close behaviors
    root.querySelector(".tm-close").addEventListener("click", closeModal);
    root.querySelector(".tm-btn-cancel").addEventListener("click", closeModal);
    root.querySelector(".tm-backdrop").addEventListener("click", closeModal);

    const escHandler = (e) => {
      if (e.key === "Escape") {
        document.removeEventListener("keydown", escHandler, true);
        closeModal();
      }
    };
    document.addEventListener("keydown", escHandler, true);

    return root;
  }

  // ============================================================
  // DYNAMIC ACTION MODAL
  // ============================================================

  function openActionModal(action) {
    const root = buildModal(action);

    // Get all form fields (inputs and selects)
    const fields = root.querySelectorAll(".tm-input[data-arg], .tm-select[data-arg]");
    const runBtn = root.querySelector(".tm-btn-run");
    const wrap = root.querySelector(".tm-term-wrap");
    const termEl = root.querySelector(".tm-term");
    const statusEl = root.querySelector(".tm-term-status");

    let term = null;
    let fit = null;

    function ensureTerminal() {
      wrap.style.display = "block";
      ensureXtermAssets();

      if (!term) {
        const TerminalCtor = getTerminalCtor();
        term = new TerminalCtor({
          convertEol: true,
          scrollback: 5000,
          fontSize: 12,
          theme: getTerminalTheme(),
        });
        // Match the terminal's padding area to its background
        termEl.style.background = term.options.theme.background;

        const FitCtor = getFitAddonCtor();
        if (FitCtor) {
          fit = new FitCtor();
          term.loadAddon(fit);
        }

        term.open(termEl);

        if (fit) {
          setTimeout(() => fit.fit(), 0);
          setTimeout(() => fit.fit(), 50);
          window.addEventListener("resize", () => fit.fit());
        }
      } else if (fit) {
        setTimeout(() => fit.fit(), 0);
        setTimeout(() => fit.fit(), 50);
      }

      return term;
    }

    async function onRun() {
      // Gather argument values
      const argValues = {};
      let hasError = false;

      // First, add hidden arguments
      action.arguments.forEach(arg => {
        if (arg.hidden && arg.value !== undefined) {
          argValues[arg.name] = arg.value;
        }
      });

      // Then gather visible field values (inputs and selects)
      fields.forEach(field => {
        const argName = field.dataset.arg;
        const argDef = action.arguments.find(a => a.name === argName);
        let value = field.value.trim();

        // Use default if field is empty and has a default defined
        if (!value && argDef?.default) {
          value = argDef.default;
        }

        if (!value && !argDef?.optional) {
          field.classList.add("tm-invalid");
          setTimeout(() => field.classList.remove("tm-invalid"), 900);
          hasError = true;
        } else {
          argValues[argName] = value;
        }
      });

      if (hasError) {
        fields[0]?.focus();
        return;
      }

      // Disable fields
      runBtn.disabled = true;
      fields.forEach(f => (f.disabled = true));

      const t = ensureTerminal();
      t.reset();
      statusEl.dataset.state = "running";
      statusEl.textContent = "Running...";

      try {
        // Build payload
        const payload = {
          actionId: action.id,
          arguments: Object.entries(argValues).map(([name, value]) => ({ name, value })),
        };

        // Show request info
        t.write(`\x1b[36mPOST ${OLIVETIN_BASE}/api/StartActionAndWait\x1b[0m\r\n`);
        t.write(`\x1b[90mAction: ${action.id}\x1b[0m\r\n`);
        Object.entries(argValues).forEach(([k, v]) => {
          t.write(`\x1b[90m  ${k}: ${v}\x1b[0m\r\n`);
        });
        t.write("\r\n");

        const raw = await gmPostJson(`${OLIVETIN_BASE}/api/StartActionAndWait`, payload);
        const obj = JSON.parse(raw);

        const output = obj?.logEntry?.output ?? null;
        const exitCode = obj?.logEntry?.exitCode;

        statusEl.dataset.state = typeof exitCode === "number" && exitCode !== 0 ? "error" : "done";
        statusEl.textContent = `Done${typeof exitCode === "number" ? ` (exit ${exitCode})` : ""}`;

        if (output) {
          t.write(output.replace(/\r?\n/g, "\r\n") + "\r\n");
        } else {
          t.write("\x1b[33mNo output returned.\x1b[0m\r\n");
        }

        if (fit) {
          setTimeout(() => fit.fit(), 0);
          setTimeout(() => fit.fit(), 50);
        }
      } catch (e) {
        statusEl.dataset.state = "error";
        statusEl.textContent = "Error";
        t.write(`\r\n\x1b[31mERROR: ${String(e)}\x1b[0m\r\n`);
      } finally {
        runBtn.disabled = false;
        fields.forEach(f => (f.disabled = false));
      }
    }

    runBtn.addEventListener("click", onRun);
    fields.forEach(field => {
      field.addEventListener("keydown", (e) => {
        if (e.key === "Enter") onRun();
      });
    });

    // Focus first input
    fields[0]?.focus();
  }

  // ============================================================
  // HEADER MENUS (Channels DVR WebUI with sidebar layout)
  // Buttons in the top header, next to the Activity icon, that open menus
  // styled like the WebUI's own dropdown menus. Colors, radius and fonts
  // come from the WebUI's theme variables, so they follow light/dark mode,
  // the named themes and the accent color.
  //
  // Keep this section identical in tm_olivetin-dropdown.user.js and
  // tm_extensions-dropdown.user.js: both scripts add their buttons to the
  // same #tm-hm-bar container and share one stylesheet.
  // ============================================================

  const HM_STYLE_ID = "tm-hm-style";
  const HM_BAR_ID = "tm-hm-bar";

  const HM_SVG_OPEN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
  const HM_ICON_SEARCH = `${HM_SVG_OPEN}<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;

  // The page has switched to the sidebar layout (as opposed to the older
  // Bootstrap navbar layout).
  function hmIsSidebarLayout() {
    return !!document.querySelector('[data-slot="sidebar-wrapper"], [data-slot="sidebar-inset"]');
  }

  function hmInjectStyles() {
    if (document.getElementById(HM_STYLE_ID)) return;
    const css = `
      #${HM_BAR_ID} { display: flex; align-items: center; gap: 4px; }

      .tm-hm-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid transparent;
        border-radius: var(--radius, 10px);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        outline: none;
        transition: background-color 0.15s, color 0.15s;
      }
      .tm-hm-btn svg { width: 16px; height: 16px; flex-shrink: 0; pointer-events: none; }
      .tm-hm-btn:hover,
      .tm-hm-btn[aria-expanded="true"] { background: var(--muted); color: var(--foreground); }
      .dark .tm-hm-btn:hover,
      .dark .tm-hm-btn[aria-expanded="true"] { background: color-mix(in oklab, var(--muted) 50%, transparent); }
      .tm-hm-btn:focus-visible {
        border-color: var(--ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
      }
      @media (max-width: 767px) {
        .tm-hm-btn { width: 32px; padding: 0; }
        .tm-hm-btn-label { display: none; }
      }

      .tm-hm-menu {
        position: fixed;
        z-index: 50;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        min-width: 240px;
        max-width: min(24rem, calc(100vw - 2rem));
        padding: 4px;
        background: var(--popover);
        color: var(--popover-foreground);
        border-radius: var(--radius, 10px);
        box-shadow: 0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent),
                    0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
        font-size: 14px;
        line-height: 20px;
        outline: none;
        transform-origin: top right;
        animation: tm-hm-in 0.1s ease-out;
      }
      .tm-hm-menu[hidden] { display: none; }
      .tm-hm-menu *, .tm-hm-menu *::before, .tm-hm-menu *::after { box-sizing: border-box; }
      @keyframes tm-hm-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }

      .tm-hm-label {
        padding: 4px 6px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--muted-foreground);
        flex-shrink: 0;
      }

      .tm-hm-sep { height: 1px; margin: 4px -4px; background: var(--border); flex-shrink: 0; }

      .tm-hm-filter {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 32px;
        margin: 0 0 4px;
        padding: 0 8px;
        border: 1px solid var(--input);
        border-radius: var(--radius, 10px);
        flex-shrink: 0;
        cursor: text;
      }
      .dark .tm-hm-filter { background: color-mix(in oklab, var(--input) 30%, transparent); }
      .tm-hm-filter svg { width: 16px; height: 16px; opacity: 0.5; flex-shrink: 0; }
      .tm-hm-filter input {
        flex: 1;
        min-width: 0;
        height: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        outline: none;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
      }
      .tm-hm-filter input::placeholder { color: var(--muted-foreground); }
      .tm-hm-filter:focus-within {
        border-color: var(--ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
      }

      .tm-hm-list { display: flex; flex-direction: column; min-height: 0; overflow-y: auto; }

      .tm-hm-item {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 6px;
        border-radius: calc(var(--radius, 10px) - 2px);
        color: inherit;
        text-decoration: none;
        cursor: pointer;
        user-select: none;
        outline: none;
      }
      .tm-hm-item:hover { color: inherit; text-decoration: none; }
      .tm-hm-item[data-highlighted] { background: var(--accent); color: var(--accent-foreground); }
      .tm-hm-item[hidden] { display: none; }
      .tm-hm-item-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      .tm-hm-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
      .tm-hm-item[data-status="running"] .tm-hm-dot {
        background: #22c55e;
        box-shadow: 0 0 0 3px color-mix(in oklab, #22c55e 20%, transparent);
      }
      .tm-hm-item[data-status="inactive"] { color: var(--muted-foreground); }
      .tm-hm-item[data-status="inactive"][data-highlighted] { color: var(--accent-foreground); }
      .tm-hm-item[data-status="inactive"] .tm-hm-dot { border: 1px solid currentColor; opacity: 0.6; }

      .tm-hm-empty {
        padding: 12px 6px;
        text-align: center;
        font-size: 14px;
        color: var(--muted-foreground);
      }
      .tm-hm-empty[hidden] { display: none; }
    `;
    const style = document.createElement("style");
    style.id = HM_STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  // The right-hand cluster of the top header (holds the Activity button)
  function hmFindHeaderSlot() {
    const header = document.querySelector('[data-slot="sidebar-inset"] header');
    if (!header) return null;
    return header.querySelector(":scope > .justify-self-end") || header.lastElementChild;
  }

  // Shared container for every script's header buttons, placed just left of
  // the Activity button
  function hmEnsureBar() {
    const existing = document.getElementById(HM_BAR_ID);
    if (existing) return existing;
    const slot = hmFindHeaderSlot();
    if (!slot) return null;
    const bar = document.createElement("div");
    bar.id = HM_BAR_ID;
    slot.prepend(bar);
    return bar;
  }

  // Only one header menu is open at a time, across both scripts
  function hmCloseAll(except) {
    document.querySelectorAll(".tm-hm-menu:not([hidden])").forEach(m => {
      if (m !== except) m.dispatchEvent(new CustomEvent("tm-hm-close"));
    });
  }

  /**
   * Create a header button + menu.
   * opts: {
   *   id, order, label, icon (svg markup), heading,
   *   items: [{ id, label, href? }],
   *   filterPlaceholder?  (shows a filter box when set),
   *   onOpen?(api)        called each time the menu opens (refresh status),
   *   onSelect?(item, event)
   *   onAltSelect?(item, el, event)  Alt+click / Alt+Enter
   * }
   * Returns api: { button, menu, setStatus(id, status, title), close() }
   */
  function hmCreateMenu(opts) {
    hmInjectStyles();
    const bar = hmEnsureBar();
    if (!bar) return null;

    const btnId = `${opts.id}-btn`;
    const menuId = `${opts.id}-menu`;
    document.getElementById(btnId)?.remove();
    document.getElementById(menuId)?.remove();

    const button = document.createElement("button");
    button.type = "button";
    button.id = btnId;
    button.className = "tm-hm-btn";
    button.dataset.tmOrder = String(opts.order ?? 0);
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", menuId);
    button.setAttribute("aria-label", opts.label);
    button.title = opts.label;
    button.innerHTML = `${opts.icon}<span class="tm-hm-btn-label">${opts.label}</span>`;

    const menu = document.createElement("div");
    menu.id = menuId;
    menu.className = "tm-hm-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", opts.label);
    menu.tabIndex = -1;
    menu.hidden = true;

    if (opts.heading) {
      const label = document.createElement("div");
      label.className = "tm-hm-label";
      label.textContent = opts.heading;
      menu.appendChild(label);
    }

    let filterInput = null;
    if (opts.filterPlaceholder) {
      const filter = document.createElement("label");
      filter.className = "tm-hm-filter";
      filter.innerHTML = `${HM_ICON_SEARCH}<input type="text" autocomplete="off" spellcheck="false" placeholder="${opts.filterPlaceholder}" aria-label="${opts.filterPlaceholder}">`;
      filterInput = filter.querySelector("input");
      menu.appendChild(filter);
    } else if (opts.heading) {
      const sep = document.createElement("div");
      sep.className = "tm-hm-sep";
      sep.setAttribute("role", "separator");
      menu.appendChild(sep);
    }

    const list = document.createElement("div");
    list.className = "tm-hm-list";
    menu.appendChild(list);

    const empty = document.createElement("div");
    empty.className = "tm-hm-empty";
    empty.textContent = "No matches";
    empty.hidden = true;
    menu.appendChild(empty);

    const itemEls = new Map();
    for (const item of opts.items) {
      const el = document.createElement(item.href ? "a" : "div");
      el.className = "tm-hm-item";
      el.setAttribute("role", "menuitem");
      el.tabIndex = -1;
      el.dataset.itemId = item.id;
      if (item.href) el.href = item.href;
      el.innerHTML = `<span class="tm-hm-dot" aria-hidden="true"></span><span class="tm-hm-item-label"></span>`;
      el.querySelector(".tm-hm-item-label").textContent = item.label;
      el._tmItem = item;
      list.appendChild(el);
      itemEls.set(item.id, el);
    }

    const visibleItems = () => [...itemEls.values()].filter(el => !el.hidden);
    const highlighted = () => list.querySelector(".tm-hm-item[data-highlighted]");

    function highlight(el, scroll) {
      highlighted()?.removeAttribute("data-highlighted");
      if (!el) return;
      el.setAttribute("data-highlighted", "");
      if (scroll) el.scrollIntoView({ block: "nearest" });
    }

    function applyFilter() {
      const q = (filterInput?.value || "").trim().toLowerCase();
      for (const el of itemEls.values()) {
        el.hidden = q !== "" && !el._tmItem.label.toLowerCase().includes(q);
      }
      const vis = visibleItems();
      empty.hidden = vis.length > 0;
      highlight(q ? vis[0] : null, true);
    }

    function position() {
      const r = button.getBoundingClientRect();
      menu.style.top = `${Math.round(r.bottom + 4)}px`;
      menu.style.right = `${Math.max(8, Math.round(window.innerWidth - r.right))}px`;
      menu.style.left = "auto";
      menu.style.maxHeight = `${Math.max(160, Math.round(window.innerHeight - r.bottom - 16))}px`;
    }

    const isOpen = () => !menu.hidden;

    function open() {
      hmCloseAll(menu);
      if (filterInput) {
        filterInput.value = "";
        applyFilter();
      }
      highlight(null);
      position();
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      list.scrollTop = 0;
      (filterInput || menu).focus({ preventScroll: true });
      if (opts.onOpen) Promise.resolve().then(() => opts.onOpen(api)).catch(() => {});
    }

    function close(returnFocus) {
      if (!isOpen()) return;
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      highlight(null);
      if (returnFocus) button.focus({ preventScroll: true });
    }

    function activate(el, event) {
      const item = el._tmItem;
      // Alt+click / Alt+Enter: optional alternate action (e.g. open in a frame)
      if (event && event.altKey && opts.onAltSelect) {
        event.preventDefault();
        close(false);
        opts.onAltSelect(item, el, event);
        return;
      }
      const modified = event && (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1);
      // Links: let the browser handle modified clicks (new tab / window)
      if (item.href && modified && (event.type === "click" || event.type === "auxclick")) {
        close(false);
        return;
      }
      if (event) event.preventDefault();
      close(false);
      // Links: Ctrl/Cmd+Enter always opens a new tab
      if (item.href && (event?.ctrlKey || event?.metaKey)) {
        window.open(el.href, "_blank");
        return;
      }
      if (item.href && !opts.onSelect) {
        window.location.href = el.href;
        return;
      }
      opts.onSelect?.(item, event);
    }

    button.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen()) close(false);
      else open();
    });
    button.addEventListener("keydown", (e) => {
      if ((e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") && !isOpen()) {
        e.preventDefault();
        open();
        if (!filterInput) highlight(visibleItems()[0], true);
      }
    });

    list.addEventListener("mousemove", (e) => {
      const el = e.target.closest(".tm-hm-item");
      if (el && !el.hasAttribute("data-highlighted")) highlight(el, false);
    });
    list.addEventListener("mouseleave", () => highlight(null));
    list.addEventListener("click", (e) => {
      const el = e.target.closest(".tm-hm-item");
      if (el) activate(el, e);
    });
    list.addEventListener("auxclick", (e) => {
      const el = e.target.closest(".tm-hm-item");
      if (el && e.button === 1) activate(el, e);
    });

    filterInput?.addEventListener("input", applyFilter);

    menu.addEventListener("keydown", (e) => {
      const vis = visibleItems();
      const cur = highlighted();
      const idx = cur ? vis.indexOf(cur) : -1;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          highlight(vis[(idx + 1) % vis.length], true);
          break;
        case "ArrowUp":
          e.preventDefault();
          highlight(vis[idx <= 0 ? vis.length - 1 : idx - 1], true);
          break;
        case "Home":
          if (e.target === filterInput) break;
          e.preventDefault();
          highlight(vis[0], true);
          break;
        case "End":
          if (e.target === filterInput) break;
          e.preventDefault();
          highlight(vis[vis.length - 1], true);
          break;
        case "Enter":
          if (cur) {
            e.preventDefault();
            activate(cur, e);
          }
          break;
        case "Escape":
          e.preventDefault();
          e.stopPropagation();
          close(true);
          break;
        case "Tab":
          close(false);
          break;
      }
    });

    menu.addEventListener("tm-hm-close", () => close(false));

    const onPointerDown = (e) => {
      if (!button.isConnected) {
        document.removeEventListener("pointerdown", onPointerDown, true);
        window.removeEventListener("resize", onResize);
        menu.remove();
        return;
      }
      if (isOpen() && !menu.contains(e.target) && !button.contains(e.target)) close(false);
    };
    const onResize = () => close(false);
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onResize);

    // Insert in order among the other scripts' buttons
    const order = Number(button.dataset.tmOrder);
    const next = [...bar.children].find(c => Number(c.dataset.tmOrder) > order);
    bar.insertBefore(button, next || null);
    document.body.appendChild(menu);

    const api = {
      button,
      menu,
      close: () => close(false),
      // status: "running" (green dot), "inactive" (dimmed, hollow dot) or "" (none)
      setStatus(id, status, title) {
        const el = itemEls.get(id);
        if (!el) return;
        if (status) el.dataset.status = status;
        else delete el.dataset.status;
        if (title !== undefined) el.title = title;
      },
      setHref(id, href) {
        const el = itemEls.get(id);
        if (el && el.tagName === "A") el.href = href;
      },
    };
    return api;
  }

  // Keep injecting for the life of the page: React re-renders the header
  // when the layout changes, which removes anything added to it.
  function hmKeepInjected(inject) {
    let queued = false;
    const run = () => {
      queued = false;
      try { inject(); } catch (e) { console.error("[tm header menus]", e); }
    };
    run();
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(run);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  // ============================================================
  // LEGACY NAVBAR MENUS (older DVR builds with the Bootstrap navbar)
  // ============================================================

  function menuIsOpen(wrapper, menu) {
    return wrapper.classList.contains("show") || menu.classList.contains("show");
  }

  function menuSetOpen(wrapper, toggle, menu, open) {
    wrapper.classList.toggle("show", open);
    menu.classList.toggle("show", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  function closeAllExcept(exceptWrapperId) {
    // Close ALL dropdowns (both native and custom) except the one being opened
    document.querySelectorAll(".nav-item.dropdown").forEach(w => {
      const m = w.querySelector(":scope > .dropdown-menu");
      const t = w.querySelector(":scope > .nav-link.dropdown-toggle");
      if (!m || !t) return;
      if (w.id === exceptWrapperId) return;
      // Close any open dropdown
      w.classList.remove("show");
      m.classList.remove("show");
      t.setAttribute("aria-expanded", "false");
    });
  }

  function injectOliveTinDropdown(navRow, settingsItem) {
    if (document.getElementById(NAV_ITEM_ID)) return true;

    const wrapper = document.createElement("div");
    wrapper.id = NAV_ITEM_ID;
    wrapper.className = "nav-item dropdown";
    wrapper.dataset.tmDropdown = "1";

    const toggle = document.createElement("a");
    toggle.id = TOGGLE_ID;
    toggle.href = "#";
    toggle.className = "dropdown-toggle nav-link";
    toggle.setAttribute("role", "button");
    toggle.setAttribute("aria-haspopup", "true");
    toggle.setAttribute("aria-expanded", "false");

    toggle.innerHTML = `<svg aria-hidden="true" focusable="false" class="svg-inline--fa fa-code fa-w-20 mr-1" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512"><path fill="currentColor" d="M392.8 1.2c-17-4.9-34.7 5-39.6 22l-128 448c-4.9 17 5 34.7 22 39.6s34.7-5 39.6-22l128-448c4.9-17-5-34.7-22-39.6zm80.6 120.1c-12.5 12.5-12.5 32.8 0 45.3L562.7 256l-89.4 89.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l112-112c12.5-12.5 12.5-32.8 0-45.3l-112-112c-12.5-12.5-32.8-12.5-45.3 0zm-306.7 0c-12.5-12.5-32.8-12.5-45.3 0l-112 112c-12.5 12.5-12.5 32.8 0 45.3l112 112c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L77.3 256l89.4-89.4c12.5-12.5 12.5-32.8 0-45.3z"/></svg><span>OliveTin</span>`;

    const menu = document.createElement("div");
    menu.id = MENU_ID;
    menu.className = "dropdown-menu";
    menu.setAttribute("aria-labelledby", TOGGLE_ID);
    menu.style.margin = "0px";

    // Add header descriptor
    const header = document.createElement("h6");
    header.className = "dropdown-header";
    header.style.fontSize = "inherit";
    header.textContent = "Run Action:";
    menu.appendChild(header);

    // Add divider line
    const divider = document.createElement("div");
    divider.className = "dropdown-divider";
    menu.appendChild(divider);

    // Build menu items from ACTIONS config
    for (const action of ACTIONS) {
      const item = document.createElement("a");
      item.className = "dropdown-item";
      item.dataset.actionId = action.id; // Store action ID for green icon lookup
      item.textContent = action.label;
      item.href = "#";

      item.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        menuSetOpen(wrapper, toggle, menu, false);
        openActionModal(action);
      });

      menu.appendChild(item);
    }

    toggle.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const wasOpen = menuIsOpen(wrapper, menu);
      closeAllExcept(wrapper.id);

      if (!wasOpen) {
        // Fetch green icons and update menu before opening
        const greenIds = await fetchGreenIcons();
        updateMenuGreenIndicators(menu, greenIds);
      }

      menuSetOpen(wrapper, toggle, menu, !wasOpen);
    });

    document.addEventListener("click", (e) => {
      if (!menuIsOpen(wrapper, menu)) return;
      if (wrapper.contains(e.target)) return;
      menuSetOpen(wrapper, toggle, menu, false);
    }, { capture: true });

    wrapper.appendChild(toggle);
    wrapper.appendChild(menu);

    if (settingsItem?.parentElement === navRow) {
      settingsItem.after(wrapper);
    } else {
      navRow.appendChild(wrapper);
    }

    return wrapper;
  }

  function injectOneClickDropdown(navRow, afterElement) {
    if (document.getElementById(ONECLICK_NAV_ITEM_ID)) return true;

    const wrapper = document.createElement("div");
    wrapper.id = ONECLICK_NAV_ITEM_ID;
    wrapper.className = "nav-item dropdown";
    wrapper.dataset.tmDropdown = "1";

    const toggle = document.createElement("a");
    toggle.id = ONECLICK_TOGGLE_ID;
    toggle.href = "#";
    toggle.className = "dropdown-toggle nav-link";
    toggle.setAttribute("role", "button");
    toggle.setAttribute("aria-haspopup", "true");
    toggle.setAttribute("aria-expanded", "false");

    // fa-arrow-pointer icon (cursor/pointer icon)
    toggle.innerHTML = `<svg aria-hidden="true" focusable="false" class="svg-inline--fa fa-arrow-pointer fa-w-20 mr-1" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512"><path fill="currentColor" d="M0 55.2V426c0 12.2 9.9 22 22 22c6.3 0 12.4-2.7 16.6-7.5L121.2 346l58.1 116.3c7.9 15.8 27.1 22.2 42.9 14.3s22.2-27.1 14.3-42.9L179.8 320H297c12.1 0 21.7-9 23-21.1c.2-1.2 .3-2.5 .3-3.9c0-7.5-3.1-14.7-8.5-19.8L68 34.7c-4.5-4.5-10.5-7-16.9-7C23.7 27.7 0 44.8 0 55.2z"/></svg><span>One-Click</span>`;

    const menu = document.createElement("div");
    menu.id = ONECLICK_MENU_ID;
    menu.className = "dropdown-menu";
    menu.setAttribute("aria-labelledby", ONECLICK_TOGGLE_ID);
    menu.style.margin = "0px";

    // Add header descriptor
    const header = document.createElement("h6");
    header.className = "dropdown-header";
    header.style.fontSize = "inherit";
    header.textContent = "Install Project:";
    menu.appendChild(header);

    // Add divider line
    const divider = document.createElement("div");
    divider.className = "dropdown-divider";
    menu.appendChild(divider);

    // Build menu items from ONE_CLICK_ACTIONS config
    for (const action of ONE_CLICK_ACTIONS) {
      const item = document.createElement("a");
      item.className = "dropdown-item";
      item.dataset.actionId = action.id; // Store action ID for running container lookup
      item.textContent = action.label;
      item.href = "#";

      item.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        menuSetOpen(wrapper, toggle, menu, false);
        openActionModal(action);
      });

      menu.appendChild(item);
    }

    toggle.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const wasOpen = menuIsOpen(wrapper, menu);
      closeAllExcept(wrapper.id);

      if (!wasOpen) {
        // Fetch running containers and update menu before opening
        const containerIds = await fetchRunningContainers();
        updateMenuGreenIndicators(menu, containerIds);
      }

      menuSetOpen(wrapper, toggle, menu, !wasOpen);
    });

    document.addEventListener("click", (e) => {
      if (!menuIsOpen(wrapper, menu)) return;
      if (wrapper.contains(e.target)) return;
      menuSetOpen(wrapper, toggle, menu, false);
    }, { capture: true });

    wrapper.appendChild(toggle);
    wrapper.appendChild(menu);

    if (afterElement?.parentElement === navRow) {
      afterElement.after(wrapper);
    } else {
      navRow.appendChild(wrapper);
    }

    return true;
  }

  function injectNavbarDropdowns() {
    if (document.getElementById(NAV_ITEM_ID) && document.getElementById(ONECLICK_NAV_ITEM_ID)) return true;

    const navRow = document.querySelector("nav.navbar .navbar-collapse .navbar-nav");
    if (!navRow) return false;

    const settingsItem = document.querySelector("#settings-nav-dropdown")?.closest(".nav-item");

    // Inject OliveTin dropdown first (after settings)
    const oliveTinWrapper = injectOliveTinDropdown(navRow, settingsItem);

    // Inject One-Click dropdown after OliveTin
    injectOneClickDropdown(navRow, oliveTinWrapper || settingsItem);

    return true;
  }

  // ============================================================
  // HEADER MENUS FOR THIS SCRIPT (OliveTin + One-Click)
  // ============================================================

  // Lucide icons ("code", "mouse-pointer-click"), matching the WebUI's icon set
  const ICON_OLIVETIN = `${HM_SVG_OPEN}<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></svg>`;
  const ICON_ONECLICK = `${HM_SVG_OPEN}<path d="M14 4.1 12 6"/><path d="m5.1 8-2.9-.8"/><path d="m6 12-1.9 2"/><path d="M7.2 2.2 8 5.1"/><path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z"/></svg>`;

  // Mark the items whose IDs are in ids with a green dot
  function applyGreenStatus(api, actions, ids, title) {
    const set = new Set(ids);
    for (const action of actions) {
      const on = set.has(action.id);
      api.setStatus(action.id, on ? "running" : "", on ? title : "");
    }
  }

  function injectHeaderMenus() {
    if (!document.getElementById("tm-olivetin-btn")) {
      hmCreateMenu({
        id: "tm-olivetin",
        order: 10,
        label: "OliveTin",
        icon: ICON_OLIVETIN,
        heading: "Run Action",
        filterPlaceholder: "Filter actions…",
        items: ACTIONS.map(action => ({ id: action.id, label: action.label, action })),
        onOpen: async (api) => applyGreenStatus(api, ACTIONS, await fetchGreenIcons(), ""),
        onSelect: (item) => openActionModal(item.action),
      });
    }

    if (!document.getElementById("tm-oneclick-btn")) {
      hmCreateMenu({
        id: "tm-oneclick",
        order: 20,
        label: "One-Click",
        icon: ICON_ONECLICK,
        heading: "Install Project",
        filterPlaceholder: "Filter projects…",
        items: ONE_CLICK_ACTIONS.map(action => ({ id: action.id, label: action.label, action })),
        onOpen: async (api) => applyGreenStatus(api, ONE_CLICK_ACTIONS, await fetchRunningContainers(), "Running"),
        onSelect: (item) => openActionModal(item.action),
      });
    }
  }

  // Header menus on the sidebar-layout WebUI, navbar dropdowns on older
  // builds. Keeps watching for the life of the page, since React re-renders
  // the header.
  hmKeepInjected(() => {
    if (hmIsSidebarLayout()) injectHeaderMenus();
    else injectNavbarDropdowns();
  });
})();
