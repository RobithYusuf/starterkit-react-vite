import {
  AlarmClock, Apple, Archive, ArrowRight, ArrowUp, Award, Bell, Book, Bot, Building, Bus, Cake,
  Calendar, Camera, Car, Cat, Check, ChevronDown, ChevronRight, CircleAlert, CircleQuestionMark,
  CircleUser, Clipboard, Clock, Cloud, CloudRain, Coffee, Coins, Compass, Cookie, CreditCard, Crown,
  Dog, Download, ExternalLink, Eye, EyeOff, Factory, File, FileText, Film, FingerprintPattern, Flag,
  Flame, Folder, Gamepad2, Gem, Ghost, Gift, Globe, Hammer, Headphones, Heart, Hourglass, House,
  IceCreamCone, Image, Inbox, Info, Key, Landmark, Laptop, Link, Lock, LockOpen, Mail, Map, MapPin,
  Medal, MessageSquare, Minus, Monitor, Moon, Music, Navigation, Package, Percent, Phone, Pizza,
  Plane, Plus, QrCode, Radio, RefreshCw, Rocket, RotateCw, Scissors, Send, Settings, Share, Shield,
  Ship, ShoppingCart, Skull, SlidersVertical, Smartphone, Snowflake, Sparkles, Speaker, Star, Store,
  Sun, Sword, Tag, Target, ThumbsUp, Ticket, Timer, TramFront, Trophy, Tv, Umbrella, Upload, User,
  Users, Video, Wallet, Warehouse, Watch, Wifi, Wind, Wrench, X, Zap, Bike,
  type LucideIcon,
} from 'lucide-react';

/**
 * The icons that `IconPicker` offers. The keys are what gets stored, so keep
 * them stable even when Lucide renames an icon. Add an import to offer more.
 */
export const ICONS: Readonly<Record<string, LucideIcon>> = {
  Gamepad2, Sword, Shield, Crown, Star, Gem, Coins, Wallet, CreditCard, ShoppingCart, Package, Gift,
  Ticket, Tag, Percent, Smartphone, Laptop, Monitor, Headphones, Wifi, Globe, Cloud, Zap, Flame,
  Sparkles, Heart, ThumbsUp, Trophy, Medal, Award, Users, User, UserCircle: CircleUser, Bot, Ghost,
  Skull, Cat, Dog, Music, Video, Image, Camera, Film, Tv, Radio, Speaker, Car, Plane, Ship, Rocket,
  Train: TramFront, Bike, Bus, Home: House, Building, Store, Warehouse, Factory, Landmark, Map,
  MapPin, Navigation, Compass, Flag, Target, Clock, AlarmClock, Calendar, Timer, Hourglass, Watch,
  Mail, MessageSquare, Phone, Bell, Send, Inbox, File, FileText, Folder, Archive, Clipboard, Book,
  Settings, Sliders: SlidersVertical, Wrench, Hammer, Scissors, Lock, Unlock: LockOpen, Key, Eye,
  EyeOff, Fingerprint: FingerprintPattern, Check, X, Plus, Minus, AlertCircle: CircleAlert, Info,
  HelpCircle: CircleQuestionMark, ChevronRight, ChevronDown, ArrowRight, ArrowUp, RefreshCw,
  RotateCw, Download, Upload, Share, Link, ExternalLink, QrCode, Sun, Moon, CloudRain, Snowflake,
  Wind, Umbrella, Coffee, Pizza, Apple, Cake, IceCream: IceCreamCone, Cookie,
};

/** Looks up a stored icon name. Unknown names return `undefined`. */
export function getIcon(name: string | null | undefined): LucideIcon | undefined {
  return name && Object.hasOwn(ICONS, name) ? ICONS[name] : undefined;
}
