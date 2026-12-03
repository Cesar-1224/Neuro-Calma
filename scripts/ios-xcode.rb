# Registra GoogleService-Info.plist y App.entitlements en el proyecto de Xcode.
# Uso: ruby scripts/ios-xcode.rb ios/App/App.xcodeproj   (requiere: gem install xcodeproj)
require 'xcodeproj'

proyecto = Xcodeproj::Project.open(ARGV[0])
objetivo = proyecto.targets.find { |t| t.name == 'App' } or abort('No se encontró el target App')
grupo = proyecto.main_group.children.find { |g| g.respond_to?(:path) && g.path == 'App' } || proyecto.main_group

plist = File.join(File.dirname(ARGV[0]), 'App', 'GoogleService-Info.plist')
if File.exist?(plist) && grupo.files.none? { |f| f.path == 'GoogleService-Info.plist' }
  ref = grupo.new_reference('GoogleService-Info.plist')
  objetivo.resources_build_phase.add_file_reference(ref)
  puts '✔ GoogleService-Info.plist agregado al proyecto de Xcode'
end

objetivo.build_configurations.each do |config|
  config.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements'
end
puts '✔ Sign in with Apple activado en el proyecto de Xcode'
proyecto.save
