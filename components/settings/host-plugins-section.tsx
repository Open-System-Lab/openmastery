"use client";

import { usePlugins } from "@/components/plugins";
import { useChrome } from "@/components/i18n";
import { SettingsRow, SettingsSection, Toggle } from "./controls";

/** Settings → Plugins: every available plugin with a per-host on/off switch.
 *  Default is off for any host that has not chosen yet; plugins stay listed. */
export function HostPluginsSection() {
	const { t, tf } = useChrome();
	const { manager, snapshot } = usePlugins();
	const plugins = [...snapshot.plugins].sort((a, b) =>
		(a.info.manifest?.name ?? a.info.id).localeCompare(b.info.manifest?.name ?? b.info.id));
	return <SettingsSection title={t("plugins.sectionTitle")} testid="section-plugin">
		{snapshot.error && <p role="alert" className="font-prose text-sm text-destructive">{snapshot.error}</p>}
		{snapshot.loading ? <p role="status" className="text-xs text-muted-foreground">{t("plugins.loading")}</p>
			: plugins.length === 0 ? <p className="text-xs text-muted-foreground">{t("plugins.empty")}</p>
				: plugins.map(plugin => {
					const name = plugin.info.manifest?.name ?? plugin.info.id;
					const description = plugin.info.manifest?.description;
					return <div key={plugin.info.id} data-testid={`plugin-toggle-${plugin.info.id}`}>
						<SettingsRow
							label={name}
							hint={description}
							dimmed={!manager || plugin.busy}
						>
							<Toggle
								label={tf("plugins.enable", { name })}
								checked={plugin.info.enabled}
								disabled={!manager || plugin.busy || !plugin.info.manifest}
								onChange={enabled => void manager?.setHostEnabled(plugin.info.id, enabled)}
							/>
						</SettingsRow>
						{plugin.error && <p role="alert" className="mt-1 break-words text-xs text-destructive">{plugin.error}</p>}
					</div>;
				})}
	</SettingsSection>;
}
