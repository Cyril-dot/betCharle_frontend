import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { userApi, paymentApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, Phone, Shield, Clock, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", phoneNumber: "" });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const [profileRes, paymentsRes] = await Promise.all([
        userApi.getMe().catch(() => null),
        paymentApi.history().catch(() => ({ data: [] })),
      ]);
      if (profileRes?.data) {
        setProfile(profileRes.data);
        setForm({
          fullName: profileRes.data.fullName || "",
          email: profileRes.data.email || "",
          phoneNumber: profileRes.data.phoneNumber || "",
        });
      }
      setPayments(paymentsRes?.data || []);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await userApi.updateMe(form);
      toast.success("Profile updated!");
      setEditing(false);
      loadProfile();
    } catch (err: any) {
      toast.error(err.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><User className="h-8 w-8 text-primary animate-pulse" /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-display font-bold text-foreground">Profile Settings</h1>

      {/* Profile Card */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-display font-semibold text-foreground">{profile?.fullName || user?.fullName}</h2>
            <p className="text-sm text-muted-foreground">{profile?.email || user?.email}</p>
            <Badge variant="outline" className="mt-1 text-xs">{profile?.role || user?.role}</Badge>
          </div>
        </div>

        {editing ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2"><User className="h-3.5 w-3.5" /> Full Name</Label>
              <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="bg-secondary border-border" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-secondary border-border" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> Phone</Label>
              <Input type="tel" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} className="bg-secondary border-border" />
            </div>
            <div className="flex gap-3">
              <Button variant="gold" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground">{profile?.email}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground">{profile?.phoneNumber || "Not set"}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-foreground">
                Joined {profile?.createdAt ? format(new Date(profile.createdAt), "MMM dd, yyyy") : "N/A"}
              </span>
            </div>
            <Button variant="gold-outline" size="sm" onClick={() => setEditing(true)} className="mt-4">Edit Profile</Button>
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-3 mb-4">
          <CreditCard className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-display font-semibold text-foreground">Payment History</h2>
        </div>
        {payments.length > 0 ? (
          <div className="space-y-3">
            {payments.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{p.purpose}</p>
                  <p className="text-xs text-muted-foreground">{p.paidAt ? format(new Date(p.paidAt), "MMM dd, yyyy HH:mm") : "Pending"}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-foreground">{p.currency} {p.amount?.toLocaleString()}</p>
                  <Badge variant="outline" className={`text-xs ${p.status === "SUCCESS" ? "text-success border-success/20" : "text-muted-foreground"}`}>
                    {p.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-6">No payment history yet</p>
        )}
      </div>
    </div>
  );
}
