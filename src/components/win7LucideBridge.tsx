import React, { useSyncExternalStore } from 'react';
import * as LucideReal from 'lucide-react-real';
import {
  Win7AeroPlaqueIcon,
  Win7AuthArrowIcon,
  Win7AwardIcon,
  Win7BeveledGlyph,
  Win7BrushIcon,
  Win7CameraIcon,
  Win7CatalogClock,
  Win7CatalogFolder,
  Win7CatalogGlobe,
  Win7CatalogGreenShield,
  Win7CatalogIconProps,
  Win7CatalogInfoOrb,
  Win7CatalogMediaFolder,
  Win7CatalogMediaPlayer,
  Win7CatalogMonitor,
  Win7CatalogNotepad,
  Win7CatalogSpeaker,
  Win7CatalogTrash,
  Win7CatalogUacShield,
  Win7CatalogUsers,
  Win7CheckOrbIcon,
  Win7ClipboardIcon,
  Win7CloudTransferIcon,
  Win7CopyIcon,
  Win7CrownIcon,
  Win7DeviceIcon,
  Win7EraserIcon,
  Win7ErrorOrbIcon,
  Win7FolderLockIcon,
  Win7FolderOpenIcon,
  Win7FolderPlusIcon,
  Win7FolderTransferIcon,
  Win7GearIcon,
  Win7GiftIcon,
  Win7HeartIcon,
  Win7HistoryArrowIcon,
  Win7HomeHouseIcon,
  Win7ImagePlusIcon,
  Win7KeyIcon,
  Win7LayersIcon,
  Win7LockIcon,
  Win7MailIcon,
  Win7MusicDiscIcon,
  Win7PaintBucketIcon,
  Win7PaintRollerIcon,
  Win7PaletteIcon,
  Win7PauseOrbIcon,
  Win7PenToolIcon,
  Win7PencilIcon,
  Win7PipetteIcon,
  Win7PowerIcon,
  Win7RedShieldIcon,
  Win7SampleImageIcon,
  Win7SaveIcon,
  Win7ScissorsIcon,
  Win7SearchIcon,
  Win7SingleUserIcon,
  Win7SlidersIcon,
  Win7SpeakerMuteIcon,
  Win7StarIcon,
  Win7UtilityIcon,
  Win7WarningTriangleIcon,
  Win7WeatherIcon,
  Win7WrenchIcon,
  Win7ZoomIcon,
} from './Win7IconCatalog';

export * from 'lucide-react-real';

const subscribeWin7Mode = (onStoreChange: () => void) => {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onStoreChange();
  window.addEventListener('jdstudio-glass-change', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('jdstudio-glass-change', handler);
    window.removeEventListener('storage', handler);
  };
};

const getWin7ModeSnapshot = (): boolean => {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-ui-glass') === 'win7-aero';
};

function useIsWin7Aero(): boolean {
  return useSyncExternalStore(subscribeWin7Mode, getWin7ModeSnapshot, () => false);
}

type Win7Renderer = (props: Win7CatalogIconProps) => React.ReactElement;

function withWin7Icon(
  RealIcon: React.ComponentType<any>,
  renderWin7: Win7Renderer
): React.ComponentType<any> {
  const Wrapped: React.FC<any> = (props) => {
    const isWin7 = useIsWin7Aero();
    if (!isWin7) {
      return <RealIcon {...props} />;
    }
    return renderWin7({
      className: props?.className,
      size: props?.size,
      style: props?.style,
      'aria-hidden': props?.['aria-hidden'],
    });
  };
  return Wrapped;
}

function makePlaqueIcon(RealIcon: React.ComponentType<any>): React.ComponentType<any> {
  return withWin7Icon(RealIcon, (p) => <Win7AeroPlaqueIcon RenderInner={RealIcon} {...p} />);
}

function makeBeveledGlyph(RealIcon: React.ComponentType<any>): React.ComponentType<any> {
  return withWin7Icon(RealIcon, (p) => <Win7BeveledGlyph RenderInner={RealIcon} {...p} />);
}

// 1. Bespoke 3D Glossy Windows 7 Icons
export const AlertCircle = withWin7Icon(LucideReal.AlertCircle, (p) => <Win7ErrorOrbIcon {...p} />);
export const AlertTriangle = withWin7Icon(LucideReal.AlertTriangle, (p) => <Win7WarningTriangleIcon {...p} />);
export const Award = withWin7Icon(LucideReal.Award, (p) => <Win7AwardIcon {...p} />);
export const Bookmark = withWin7Icon(LucideReal.Bookmark, (p) => <Win7UtilityIcon kind="bookmark" {...p} />);
export const Box = withWin7Icon(LucideReal.Box, (p) => <Win7UtilityIcon kind="package" {...p} />);
export const Camera = withWin7Icon(LucideReal.Camera, (p) => <Win7CameraIcon {...p} />);
export const CheckCircle2 = withWin7Icon(LucideReal.CheckCircle2, (p) => <Win7CheckOrbIcon {...p} />);
export const ClipboardPaste = withWin7Icon(LucideReal.ClipboardPaste, (p) => <Win7ClipboardIcon {...p} />);
export const Cloud = withWin7Icon(LucideReal.Cloud, (p) => <Win7CloudTransferIcon kind="cloud" {...p} />);
export const CloudRain = withWin7Icon(LucideReal.CloudRain, (p) => <Win7WeatherIcon kind="rain" {...p} />);
export const CloudSnow = withWin7Icon(LucideReal.CloudSnow, (p) => <Win7WeatherIcon kind="snow" {...p} />);
export const CloudSun = withWin7Icon(LucideReal.CloudSun, (p) => <Win7WeatherIcon kind="cloudSun" {...p} />);
export const Compass = withWin7Icon(LucideReal.Compass, (p) => <Win7UtilityIcon kind="compass" {...p} />);
export const Copy = withWin7Icon(LucideReal.Copy, (p) => <Win7CopyIcon {...p} />);
export const CopyPlus = withWin7Icon(LucideReal.CopyPlus, (p) => <Win7CopyIcon {...p} />);
export const Crown = withWin7Icon(LucideReal.Crown, (p) => <Win7CrownIcon {...p} />);
export const Disc = withWin7Icon(LucideReal.Disc, (p) => <Win7MusicDiscIcon withNote={false} {...p} />);
export const Download = withWin7Icon(LucideReal.Download, (p) => <Win7CloudTransferIcon kind="download" {...p} />);
export const Droplet = withWin7Icon(LucideReal.Droplet, (p) => <Win7WeatherIcon kind="drop" {...p} />);
export const Droplets = withWin7Icon(LucideReal.Droplets, (p) => <Win7WeatherIcon kind="drop" {...p} />);
export const Edit3 = withWin7Icon(LucideReal.Edit3, (p) => <Win7PencilIcon {...p} />);
export const Eraser = withWin7Icon(LucideReal.Eraser, (p) => <Win7EraserIcon {...p} />);
export const ExternalLink = withWin7Icon(LucideReal.ExternalLink, (p) => <Win7AuthArrowIcon kind="external" {...p} />);
export const Eye = withWin7Icon(LucideReal.Eye, (p) => <Win7UtilityIcon kind="eye" {...p} />);
export const EyeOff = withWin7Icon(LucideReal.EyeOff, (p) => <Win7UtilityIcon kind="eyeOff" {...p} />);
export const FileText = withWin7Icon(LucideReal.FileText, (p) => <Win7CatalogNotepad {...p} />);
export const Film = withWin7Icon(LucideReal.Film, (p) => <Win7CatalogMediaFolder {...p} />);
export const Flame = withWin7Icon(LucideReal.Flame, (p) => <Win7WeatherIcon kind="flame" {...p} />);
export const Folder = withWin7Icon(LucideReal.Folder, (p) => <Win7CatalogFolder {...p} />);
export const FolderInput = withWin7Icon(LucideReal.FolderInput, (p) => <Win7FolderTransferIcon dir="in" {...p} />);
export const FolderLock = withWin7Icon(LucideReal.FolderLock, (p) => <Win7FolderLockIcon {...p} />);
export const FolderOpen = withWin7Icon(LucideReal.FolderOpen, (p) => <Win7FolderOpenIcon {...p} />);
export const FolderOutput = withWin7Icon(LucideReal.FolderOutput, (p) => <Win7FolderTransferIcon dir="out" {...p} />);
export const FolderPlus = withWin7Icon(LucideReal.FolderPlus, (p) => <Win7FolderPlusIcon {...p} />);
export const Gamepad2 = withWin7Icon(LucideReal.Gamepad2, (p) => <Win7DeviceIcon kind="gamepad" {...p} />);
export const Gauge = withWin7Icon(LucideReal.Gauge, (p) => <Win7UtilityIcon kind="gauge" {...p} />);
export const Gift = withWin7Icon(LucideReal.Gift, (p) => <Win7GiftIcon {...p} />);
export const GitBranch = withWin7Icon(LucideReal.GitBranch, (p) => <Win7UtilityIcon kind="nodes" {...p} />);
export const Globe = withWin7Icon(LucideReal.Globe, (p) => <Win7CatalogGlobe {...p} />);
export const HardDrive = withWin7Icon(LucideReal.HardDrive, (p) => <Win7DeviceIcon kind="drive" {...p} />);
export const Heart = withWin7Icon(LucideReal.Heart, (p) => <Win7HeartIcon {...p} />);
export const Highlighter = withWin7Icon(LucideReal.Highlighter, (p) => <Win7BrushIcon {...p} />);
export const Home = withWin7Icon(LucideReal.Home, (p) => <Win7HomeHouseIcon {...p} />);
export const Image = withWin7Icon(LucideReal.Image, (p) => <Win7SampleImageIcon {...p} />);
export const ImagePlus = withWin7Icon(LucideReal.ImagePlus, (p) => <Win7ImagePlusIcon {...p} />);
export const Info = withWin7Icon(LucideReal.Info, (p) => <Win7CatalogInfoOrb {...p} />);
export const KeyRound = withWin7Icon(LucideReal.KeyRound, (p) => <Win7KeyIcon {...p} />);
export const Keyboard = withWin7Icon(LucideReal.Keyboard, (p) => <Win7DeviceIcon kind="keyboard" {...p} />);
export const Layers = withWin7Icon(LucideReal.Layers, (p) => <Win7LayersIcon {...p} />);
export const Lightbulb = withWin7Icon(LucideReal.Lightbulb, (p) => <Win7WeatherIcon kind="bulb" {...p} />);
export const Link2 = withWin7Icon(LucideReal.Link2, (p) => <Win7UtilityIcon kind="link" {...p} />);
export const Lock = withWin7Icon(LucideReal.Lock, (p) => <Win7LockIcon unlocked={false} {...p} />);
export const LogIn = withWin7Icon(LucideReal.LogIn, (p) => <Win7AuthArrowIcon kind="in" {...p} />);
export const LogOut = withWin7Icon(LucideReal.LogOut, (p) => <Win7AuthArrowIcon kind="out" {...p} />);
export const Mail = withWin7Icon(LucideReal.Mail, (p) => <Win7MailIcon {...p} />);
export const MessageSquarePlus = withWin7Icon(LucideReal.MessageSquarePlus, (p) => <Win7UtilityIcon kind="chat" {...p} />);
export const Monitor = withWin7Icon(LucideReal.Monitor, (p) => <Win7CatalogMonitor {...p} />);
export const Moon = withWin7Icon(LucideReal.Moon, (p) => <Win7WeatherIcon kind="moon" {...p} />);
export const Music = withWin7Icon(LucideReal.Music, (p) => <Win7MusicDiscIcon withNote={true} {...p} />);
export const Package = withWin7Icon(LucideReal.Package, (p) => <Win7UtilityIcon kind="package" {...p} />);
export const PaintBucket = withWin7Icon(LucideReal.PaintBucket, (p) => <Win7PaintBucketIcon {...p} />);
export const PaintRoller = withWin7Icon(LucideReal.PaintRoller, (p) => <Win7PaintRollerIcon {...p} />);
export const Palette = withWin7Icon(LucideReal.Palette, (p) => <Win7PaletteIcon {...p} />);
export const Pause = withWin7Icon(LucideReal.Pause, (p) => <Win7PauseOrbIcon {...p} />);
export const PenTool = withWin7Icon(LucideReal.PenTool, (p) => <Win7PenToolIcon {...p} />);
export const Pencil = withWin7Icon(LucideReal.Pencil, (p) => <Win7PencilIcon {...p} />);
export const PersonStanding = withWin7Icon(LucideReal.PersonStanding, (p) => <Win7UtilityIcon kind="rig" {...p} />);
export const Pin = withWin7Icon(LucideReal.Pin, (p) => <Win7UtilityIcon kind="pin" {...p} />);
export const PinOff = withWin7Icon(LucideReal.PinOff, (p) => <Win7UtilityIcon kind="pinOff" {...p} />);
export const Pipette = withWin7Icon(LucideReal.Pipette, (p) => <Win7PipetteIcon {...p} />);
export const Play = withWin7Icon(LucideReal.Play, (p) => <Win7CatalogMediaPlayer {...p} />);
export const Power = withWin7Icon(LucideReal.Power, (p) => <Win7PowerIcon {...p} />);
export const Redo2 = withWin7Icon(LucideReal.Redo2, (p) => <Win7HistoryArrowIcon kind="redo" {...p} />);
export const RefreshCw = withWin7Icon(LucideReal.RefreshCw, (p) => <Win7HistoryArrowIcon kind="refresh" {...p} />);
export const Repeat = withWin7Icon(LucideReal.Repeat, (p) => <Win7HistoryArrowIcon kind="repeat" {...p} />);
export const RotateCcw = withWin7Icon(LucideReal.RotateCcw, (p) => <Win7HistoryArrowIcon kind="undo" {...p} />);
export const RotateCw = withWin7Icon(LucideReal.RotateCw, (p) => <Win7HistoryArrowIcon kind="redo" {...p} />);
export const Route = withWin7Icon(LucideReal.Route, (p) => <Win7UtilityIcon kind="nodes" {...p} />);
export const Ruler = withWin7Icon(LucideReal.Ruler, (p) => <Win7UtilityIcon kind="ruler" {...p} />);
export const Save = withWin7Icon(LucideReal.Save, (p) => <Win7SaveIcon {...p} />);
export const Scissors = withWin7Icon(LucideReal.Scissors, (p) => <Win7ScissorsIcon {...p} />);
export const Search = withWin7Icon(LucideReal.Search, (p) => <Win7SearchIcon {...p} />);
export const Send = withWin7Icon(LucideReal.Send, (p) => <Win7AuthArrowIcon kind="send" {...p} />);
export const Settings = withWin7Icon(LucideReal.Settings, (p) => <Win7GearIcon {...p} />);
export const Share = withWin7Icon(LucideReal.Share, (p) => <Win7AuthArrowIcon kind="share" {...p} />);
export const Share2 = withWin7Icon(LucideReal.Share2, (p) => <Win7AuthArrowIcon kind="share" {...p} />);
export const Shield = withWin7Icon(LucideReal.Shield, (p) => <Win7CatalogUacShield {...p} />);
export const ShieldAlert = withWin7Icon(LucideReal.ShieldAlert, (p) => <Win7RedShieldIcon {...p} />);
export const ShieldCheck = withWin7Icon(LucideReal.ShieldCheck, (p) => <Win7CatalogGreenShield {...p} />);
export const Sliders = withWin7Icon(LucideReal.Sliders, (p) => <Win7SlidersIcon {...p} />);
export const SlidersHorizontal = withWin7Icon(LucideReal.SlidersHorizontal, (p) => <Win7SlidersIcon {...p} />);
export const Smartphone = withWin7Icon(LucideReal.Smartphone, (p) => <Win7DeviceIcon kind="phone" {...p} />);
export const Snowflake = withWin7Icon(LucideReal.Snowflake, (p) => <Win7WeatherIcon kind="snow" {...p} />);
export const Sparkle = withWin7Icon(LucideReal.Sparkle, (p) => <Win7WeatherIcon kind="sparkles" {...p} />);
export const Sparkles = withWin7Icon(LucideReal.Sparkles, (p) => <Win7WeatherIcon kind="sparkles" {...p} />);
export const Spline = withWin7Icon(LucideReal.Spline, (p) => <Win7PenToolIcon {...p} />);
export const Star = withWin7Icon(LucideReal.Star, (p) => <Win7StarIcon {...p} />);
export const Sun = withWin7Icon(LucideReal.Sun, (p) => <Win7WeatherIcon kind="sun" {...p} />);
export const SunMedium = withWin7Icon(LucideReal.SunMedium, (p) => <Win7WeatherIcon kind="sun" {...p} />);
export const SwatchBook = withWin7Icon(LucideReal.SwatchBook, (p) => <Win7PaletteIcon {...p} />);
export const Timer = withWin7Icon(LucideReal.Timer, (p) => <Win7UtilityIcon kind="timer" {...p} />);
export const Trash2 = withWin7Icon(LucideReal.Trash2, (p) => <Win7CatalogTrash {...p} />);
export const Tv = withWin7Icon(LucideReal.Tv, (p) => <Win7DeviceIcon kind="tv" {...p} />);
export const Undo2 = withWin7Icon(LucideReal.Undo2, (p) => <Win7HistoryArrowIcon kind="undo" {...p} />);
export const Unlink = withWin7Icon(LucideReal.Unlink, (p) => <Win7UtilityIcon kind="unlink" {...p} />);
export const Unlock = withWin7Icon(LucideReal.Unlock, (p) => <Win7LockIcon unlocked={true} {...p} />);
export const Upload = withWin7Icon(LucideReal.Upload, (p) => <Win7CloudTransferIcon kind="upload" {...p} />);
export const UploadCloud = withWin7Icon(LucideReal.UploadCloud, (p) => <Win7CloudTransferIcon kind="uploadCloud" {...p} />);
export const User = withWin7Icon(LucideReal.User, (p) => <Win7SingleUserIcon {...p} />);
export const UserCheck = withWin7Icon(LucideReal.UserCheck, (p) => <Win7SingleUserIcon {...p} />);
export const UserPlus = withWin7Icon(LucideReal.UserPlus, (p) => <Win7CatalogUsers {...p} />);
export const Users = withWin7Icon(LucideReal.Users, (p) => <Win7CatalogUsers {...p} />);
export const Video = withWin7Icon(LucideReal.Video, (p) => <Win7CatalogMediaFolder {...p} />);
export const Volume2 = withWin7Icon(LucideReal.Volume2, (p) => <Win7CatalogSpeaker {...p} />);
export const VolumeX = withWin7Icon(LucideReal.VolumeX, (p) => <Win7SpeakerMuteIcon {...p} />);
export const Wand2 = withWin7Icon(LucideReal.Wand2, (p) => <Win7WeatherIcon kind="wand" {...p} />);
export const Waypoints = withWin7Icon(LucideReal.Waypoints, (p) => <Win7UtilityIcon kind="nodes" {...p} />);
export const Wrench = withWin7Icon(LucideReal.Wrench, (p) => <Win7WrenchIcon {...p} />);
export const Zap = withWin7Icon(LucideReal.Zap, (p) => <Win7WeatherIcon kind="zap" {...p} />);
export const ZoomIn = withWin7Icon(LucideReal.ZoomIn, (p) => <Win7ZoomIcon kind="in" {...p} />);
export const ZoomOut = withWin7Icon(LucideReal.ZoomOut, (p) => <Win7ZoomIcon kind="out" {...p} />);

// Bonus Clock icon if used anywhere
export const Clock = withWin7Icon(LucideReal.Clock, (p) => <Win7CatalogClock {...p} />);

// 2. 3D Glossy Beveled Action/Glyph Primitives (safe inside Ruby-Red [X], Aqua, Emerald buttons)
export const ArrowDown = makeBeveledGlyph(LucideReal.ArrowDown);
export const ArrowLeft = makeBeveledGlyph(LucideReal.ArrowLeft);
export const ArrowLeftRight = makeBeveledGlyph(LucideReal.ArrowLeftRight);
export const ArrowRight = makeBeveledGlyph(LucideReal.ArrowRight);
export const ArrowRightLeft = makeBeveledGlyph(LucideReal.ArrowRightLeft);
export const ArrowUp = makeBeveledGlyph(LucideReal.ArrowUp);
export const ArrowUpRight = makeBeveledGlyph(LucideReal.ArrowUpRight);
export const Check = makeBeveledGlyph(LucideReal.Check);
export const ChevronDown = makeBeveledGlyph(LucideReal.ChevronDown);
export const ChevronLeft = makeBeveledGlyph(LucideReal.ChevronLeft);
export const ChevronRight = makeBeveledGlyph(LucideReal.ChevronRight);
export const ChevronUp = makeBeveledGlyph(LucideReal.ChevronUp);
export const GripHorizontal = makeBeveledGlyph(LucideReal.GripHorizontal);
export const GripVertical = makeBeveledGlyph(LucideReal.GripVertical);
export const Loader2 = makeBeveledGlyph(LucideReal.Loader2);
export const Minus = makeBeveledGlyph(LucideReal.Minus);
export const MoreVertical = makeBeveledGlyph(LucideReal.MoreVertical);
export const MoveRight = makeBeveledGlyph(LucideReal.MoveRight);
export const Plus = makeBeveledGlyph(LucideReal.Plus);
export const X = makeBeveledGlyph(LucideReal.X);

// 3. 3D Windows 7 Aero Frosted Crystal Plaque Icons (Studio tools, shapes, 3D/rigging, panels, effects)
export const Activity = makePlaqueIcon(LucideReal.Activity);
export const Aperture = makePlaqueIcon(LucideReal.Aperture);
export const Bone = makePlaqueIcon(LucideReal.Bone);
export const BoxSelect = makePlaqueIcon(LucideReal.BoxSelect);
export const Brain = makePlaqueIcon(LucideReal.Brain);
export const Circle = makePlaqueIcon(LucideReal.Circle);
export const CircleDot = makePlaqueIcon(LucideReal.CircleDot);
export const Contrast = makePlaqueIcon(LucideReal.Contrast);
export const Crop = makePlaqueIcon(LucideReal.Crop);
export const Crosshair = makePlaqueIcon(LucideReal.Crosshair);
export const Dices = makePlaqueIcon(LucideReal.Dices);
export const Expand = makePlaqueIcon(LucideReal.Expand);
export const Fingerprint = makePlaqueIcon(LucideReal.Fingerprint);
export const FlipHorizontal = makePlaqueIcon(LucideReal.FlipHorizontal);
export const FlipHorizontal2 = makePlaqueIcon(LucideReal.FlipHorizontal2);
export const Ghost = makePlaqueIcon(LucideReal.Ghost);
export const Grid = makePlaqueIcon(LucideReal.Grid);
export const Grid2x2 = makePlaqueIcon(LucideReal.Grid2x2);
export const Grid3x3 = makePlaqueIcon(LucideReal.Grid3x3);
export const Hand = makePlaqueIcon(LucideReal.Hand);
export const Hexagon = makePlaqueIcon(LucideReal.Hexagon);
export const Infinity = makePlaqueIcon(LucideReal.Infinity);
export const Lasso = makePlaqueIcon(LucideReal.Lasso);
export const LayoutGrid = makePlaqueIcon(LucideReal.LayoutGrid);
export const ListChecks = makePlaqueIcon(LucideReal.ListChecks);
export const Maximize = makePlaqueIcon(LucideReal.Maximize);
export const Maximize2 = makePlaqueIcon(LucideReal.Maximize2);
export const Merge = makePlaqueIcon(LucideReal.Merge);
export const Minimize2 = makePlaqueIcon(LucideReal.Minimize2);
export const Move = makePlaqueIcon(LucideReal.Move);
export const Orbit = makePlaqueIcon(LucideReal.Orbit);
export const PanelLeftClose = makePlaqueIcon(LucideReal.PanelLeftClose);
export const PanelLeftOpen = makePlaqueIcon(LucideReal.PanelLeftOpen);
export const PanelRightClose = makePlaqueIcon(LucideReal.PanelRightClose);
export const PanelRightOpen = makePlaqueIcon(LucideReal.PanelRightOpen);
export const Rainbow = makePlaqueIcon(LucideReal.Rainbow);
export const Rotate3d = makePlaqueIcon(LucideReal.Rotate3d);
export const Rows3 = makePlaqueIcon(LucideReal.Rows3);
export const Scale = makePlaqueIcon(LucideReal.Scale);
export const Scan = makePlaqueIcon(LucideReal.Scan);
export const Shell = makePlaqueIcon(LucideReal.Shell);
export const Smile = makePlaqueIcon(LucideReal.Smile);
export const SplitSquareVertical = makePlaqueIcon(LucideReal.SplitSquareVertical);
export const SprayCan = makePlaqueIcon(LucideReal.SprayCan);
export const Square = makePlaqueIcon(LucideReal.Square);
export const Stamp = makePlaqueIcon(LucideReal.Stamp);
export const Table2 = makePlaqueIcon(LucideReal.Table2);
export const Tag = makePlaqueIcon(LucideReal.Tag);
export const Thermometer = makePlaqueIcon(LucideReal.Thermometer);
export const TrendingUp = makePlaqueIcon(LucideReal.TrendingUp);
export const Triangle = makePlaqueIcon(LucideReal.Triangle);
export const Type = makePlaqueIcon(LucideReal.Type);
export const Waves = makePlaqueIcon(LucideReal.Waves);
export const Wind = makePlaqueIcon(LucideReal.Wind);
