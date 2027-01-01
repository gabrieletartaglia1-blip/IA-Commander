package io.github.gabrieletartaglia1.iacommander;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Riceve da Android l'esito dell'installazione. Se riesce, l'app è già stata sostituita e non arriva niente qui. */
public class InstallReceiver extends BroadcastReceiver {
    @Override
    @SuppressWarnings("deprecation")
    public void onReceive(Context context, Intent intent) {
        Updater u = Updater.current;
        if (u == null) return;
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent dialog = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (dialog != null) u.confirm(dialog);
        } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
            u.cancelled();
        } else if (status != PackageInstaller.STATUS_SUCCESS) {
            u.failed(intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
        }
    }
}
